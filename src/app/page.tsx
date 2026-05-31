'use client';

import { useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useFleetStore } from '@/lib/store';
import Dashboard from '@/components/fleet/Dashboard';
import BookingForm from '@/components/fleet/BookingForm';
import BookingList from '@/components/fleet/BookingList';
import VehicleManager from '@/components/fleet/VehicleManager';
import SettingsPanel from '@/components/fleet/SettingsPanel';
import AIAssistant from '@/components/fleet/AIAssistant';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  LayoutDashboard,
  CalendarPlus,
  List,
  Car,
  Settings,
  Bot,
  Download,
  LogOut,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'bookings' as const, label: 'Bookings', icon: List },
  { id: 'vehicles' as const, label: 'Vehicles', icon: Car },
  { id: 'settings' as const, label: 'Settings', icon: Settings },
  { id: 'assistant' as const, label: 'AI Assistant', icon: Bot },
];

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { activeTab, setActiveTab, hydrate, editingBooking, bookings } = useFleetStore();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      hydrate();
    }
  }, [status, hydrate]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#ffffff]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#181d26] mx-auto mb-3" />
          <p className="text-sm text-[#41454d]">Loading FleetHub...</p>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return null;
  }

  const handleExport = async () => {
    try {
      const res = await fetch('/api/export');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fleet-data.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const ActiveIcon = navItems.find((n) => n.id === activeTab)?.icon;

  const userRole = (session?.user as { role?: string })?.role || 'member';
  const isAdmin = userRole === 'admin';
  const userName = session?.user?.name || 'User';

  return (
    <div className="min-h-screen flex flex-col bg-[#ffffff]">
      {/* Header - 64px, white canvas, no shadow */}
      <header className="sticky top-0 z-40 border-b border-[#dddddd] bg-[#ffffff]">
        <div className="flex items-center justify-between px-4 lg:px-8 h-16">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-[6px] bg-[#181d26] flex items-center justify-center">
                <Car className="h-4 w-4 text-[#ffffff]" />
              </div>
              <div>
                <h1 className="text-[15px] font-medium tracking-tight leading-none text-[#181d26]">FleetHub</h1>
                <p className="text-[11px] text-[#41454d] leading-none mt-0.5">Fleet Management</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="hidden sm:flex text-xs font-medium bg-[#f8fafc] text-[#41454d] border border-[#dddddd]">
              {bookings.length} bookings
            </Badge>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-[#41454d] hover:text-[#181d26] hover:bg-[#f8fafc]" onClick={handleExport} title="Export for OneDrive">
              <Download className="h-4 w-4" />
            </Button>
            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2 h-8 px-2 text-[#333840] hover:bg-[#f8fafc]">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-xs bg-[#f8fafc] text-[#181d26] font-medium border border-[#dddddd]">
                      {userName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline text-sm font-medium text-[#333840]">{userName}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 hidden sm:inline-flex font-medium border-[#dddddd] text-[#41454d]">
                    {userRole}
                  </Badge>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-3 py-2">
                  <p className="text-sm font-medium text-[#181d26]">{userName}</p>
                  <p className="text-xs text-[#41454d] capitalize">{userRole}</p>
                </div>
                <DropdownMenuSeparator className="bg-[#dddddd]" />
                <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/login' })} className="text-[#b91c1c] focus:text-[#b91c1c]">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Sidebar - clean white, #181d26 active state */}
        <nav className="hidden lg:flex lg:w-56 lg:flex-col lg:border-r lg:border-[#dddddd] lg:bg-[#ffffff] lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)]">
          <div className="flex flex-col gap-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              if (item.id === 'settings' && !isAdmin) return null;
              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  className={cn(
                    'justify-start gap-3 h-10 px-3 text-sm font-medium rounded-[6px] transition-colors',
                    activeTab === item.id
                      ? 'bg-[#181d26] text-[#ffffff] hover:bg-[#0d1218] hover:text-[#ffffff]'
                      : 'text-[#333840] hover:bg-[#f8fafc] hover:text-[#181d26]'
                  )}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Button>
              );
            })}
          </div>

          {/* New Booking Quick Button */}
          {activeTab !== 'bookings' && (
            <div className="px-3 mt-auto pb-3">
              <Button
                className="w-full gap-2 rounded-[12px] font-medium"
                onClick={() => setActiveTab('bookings')}
              >
                <CalendarPlus className="h-4 w-4" />
                New Booking
              </Button>
            </div>
          )}
        </nav>

        {/* Mobile Nav */}
        <div className="lg:hidden border-b border-[#dddddd] bg-[#ffffff] sticky top-16 z-30">
          <div className="flex items-center gap-1 overflow-x-auto px-3 py-2 scrollbar-hide">
            {navItems.map((item) => {
              const Icon = item.icon;
              if (item.id === 'settings' && !isAdmin) return null;
              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'flex-shrink-0 gap-2 h-9 px-3 rounded-[6px] text-xs font-medium transition-colors',
                    activeTab === item.id
                      ? 'bg-[#181d26] text-[#ffffff] hover:bg-[#0d1218] hover:text-[#ffffff]'
                      : 'text-[#41454d] hover:bg-[#f8fafc] hover:text-[#181d26]'
                  )}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Button>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto space-y-8">
            {/* Tab Title */}
            <div className="flex items-center gap-3">
              {ActiveIcon && <ActiveIcon className="h-5 w-5 text-[#41454d]" />}
              <h2 className="text-2xl font-normal text-[#181d26] leading-tight">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
            </div>

            {/* Tab Content */}
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'bookings' && (
              <div className="space-y-8">
                <BookingForm />
                <BookingList />
              </div>
            )}
            {activeTab === 'vehicles' && <VehicleManager />}
            {activeTab === 'settings' && isAdmin && <SettingsPanel />}
            {activeTab === 'assistant' && <AIAssistant />}
          </div>
        </main>

        {/* AI Assistant Side Panel on Desktop */}
        {activeTab !== 'assistant' && (
          <aside className="hidden xl:block xl:w-80 xl:border-l xl:border-[#dddddd] xl:bg-[#ffffff] xl:sticky xl:top-16 xl:h-[calc(100vh-4rem)]">
            <div className="p-3 h-full">
              <AIAssistant />
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
