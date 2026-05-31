import { create } from 'zustand';
import type { Vehicle, Booking, FleetSettings, ChatMessage, ActiveTab, CustomColumn } from './types';
import { DEFAULT_SETTINGS } from './types';

interface FleetStore {
  // Navigation
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;

  // Vehicles
  vehicles: Vehicle[];
  setVehicles: (vehicles: Vehicle[]) => void;
  addVehicle: (vehicle: Vehicle) => void;
  updateVehicle: (id: string, data: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;

  // Bookings
  bookings: Booking[];
  setBookings: (bookings: Booking[]) => void;
  addBooking: (booking: Booking) => void;
  updateBooking: (id: string, data: Partial<Booking>) => void;
  deleteBooking: (id: string) => void;

  // Settings
  settings: FleetSettings;
  setSettings: (settings: FleetSettings) => void;
  updateSettings: (partial: Partial<FleetSettings>) => void;

  // Chat
  chatMessages: ChatMessage[];
  addChatMessage: (msg: ChatMessage) => void;
  clearChat: () => void;
  isChatLoading: boolean;
  setIsChatLoading: (loading: boolean) => void;
  isListening: boolean;
  setIsListening: (listening: boolean) => void;

  // UI State
  editingBooking: Booking | null;
  setEditingBooking: (booking: Booking | null) => void;
  shareDialogBooking: Booking | null;
  setShareDialogBooking: (booking: Booking | null) => void;

  // Actions
  hydrate: () => Promise<void>;
}

export const useFleetStore = create<FleetStore>((set, get) => ({
  // Navigation
  activeTab: 'dashboard',
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Vehicles
  vehicles: [],
  setVehicles: (vehicles) => set({ vehicles }),
  addVehicle: (vehicle) => set((s) => ({ vehicles: [...s.vehicles, vehicle] })),
  updateVehicle: (id, data) =>
    set((s) => ({
      vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...data } : v)),
    })),
  deleteVehicle: (id) =>
    set((s) => ({ vehicles: s.vehicles.filter((v) => v.id !== id) })),

  // Bookings
  bookings: [],
  setBookings: (bookings) => set({ bookings }),
  addBooking: (booking) => set((s) => ({ bookings: [...s.bookings, booking] })),
  updateBooking: (id, data) =>
    set((s) => ({
      bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...data } : b)),
    })),
  deleteBooking: (id) =>
    set((s) => ({ bookings: s.bookings.filter((b) => b.id !== id) })),

  // Settings
  settings: DEFAULT_SETTINGS,
  setSettings: (settings) => set({ settings }),
  updateSettings: (partial) =>
    set((s) => ({ settings: { ...s.settings, ...partial } })),

  // Chat
  chatMessages: [],
  addChatMessage: (msg) =>
    set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  clearChat: () => set({ chatMessages: [] }),
  isChatLoading: false,
  setIsChatLoading: (loading) => set({ isChatLoading: loading }),
  isListening: false,
  setIsListening: (listening) => set({ isListening: listening }),

  // UI State
  editingBooking: null,
  setEditingBooking: (booking) => set({ editingBooking: booking }),
  shareDialogBooking: null,
  setShareDialogBooking: (booking) => set({ shareDialogBooking: booking }),

  // Hydrate from API
  hydrate: async () => {
    try {
      const [vehiclesRes, bookingsRes, settingsRes] = await Promise.all([
        fetch('/api/vehicles'),
        fetch('/api/bookings'),
        fetch('/api/settings'),
      ]);
      const vehicles = await vehiclesRes.json();
      const bookings = await bookingsRes.json();
      const settings = await settingsRes.json();

      set({
        vehicles: vehicles || [],
        bookings: (bookings || []).map((b: Record<string, unknown>) => ({
          ...b,
          customFields: typeof b.customFields === 'string' ? JSON.parse(b.customFields) : (b.customFields || {}),
          shareWith: typeof b.shareWith === 'string' ? JSON.parse(b.shareWith) : (b.shareWith || []),
        })),
        settings: settings || DEFAULT_SETTINGS,
      });
    } catch (err) {
      console.error('Failed to hydrate:', err);
    }
  },
}));
