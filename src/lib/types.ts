export interface Vehicle {
  id: string;
  name: string;
  type: string;
  licensePlate: string | null;
  status: string;
  notes: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  vehicleId: string;
  vehicle?: Vehicle;
  userName: string;
  purpose: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  remarks: string | null;
  customFields: Record<string, string>;
  shareWith: string[];
  shareNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomColumn {
  id: string;
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  options?: string[];
}

export interface FleetSettings {
  statuses: string[];
  vehicleTypes: string[];
  customColumns: CustomColumn[];
  shareMessage: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  isVoice?: boolean;
}

export const DEFAULT_SETTINGS: FleetSettings = {
  statuses: ['pending', 'confirmed', 'in-use', 'returned', 'cancelled'],
  vehicleTypes: ['sedan', 'suv', 'pickup', 'van', 'bus', 'motorcycle', 'other'],
  customColumns: [],
  shareMessage: 'Hi, I would like to share this ride with you. Is that possible?',
};

export type ActiveTab = 'dashboard' | 'bookings' | 'vehicles' | 'settings' | 'assistant';
