'use client';

import { useFleetStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Car, Users, AlertCircle, Clock } from 'lucide-react';

function getStatusColor(status: string) {
  const colors: Record<string, string> = {
    available: 'bg-[#f8fafc] text-[#006400] border border-[#39bf45]/30',
    'in-use': 'bg-[#f8fafc] text-[#b45309] border border-[#d97706]/30',
    maintenance: 'bg-[#f8fafc] text-[#b91c1c] border border-[#dc2626]/30',
    reserved: 'bg-[#f8fafc] text-[#1b61c9] border border-[#458fff]/30',
  };
  return colors[status] || 'bg-[#f8fafc] text-[#41454d] border border-[#dddddd]';
}

function getBookingStatusColor(status: string) {
  const colors: Record<string, string> = {
    pending: 'bg-[#f8fafc] text-[#b45309] border border-[#d97706]/30',
    confirmed: 'bg-[#f8fafc] text-[#006400] border border-[#39bf45]/30',
    'in-use': 'bg-[#f8fafc] text-[#1b61c9] border border-[#458fff]/30',
    returned: 'bg-[#f8fafc] text-[#41454d] border border-[#dddddd]',
    cancelled: 'bg-[#f8fafc] text-[#b91c1c] border border-[#dc2626]/30',
  };
  return colors[status] || 'bg-[#f8fafc] text-[#41454d] border border-[#dddddd]';
}

export default function Dashboard() {
  const { vehicles, bookings, setActiveTab } = useFleetStore();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const activeBookings = bookings.filter((b) => {
    const start = new Date(b.periodStart);
    const end = new Date(b.periodEnd);
    return start <= today && end >= today && b.status !== 'cancelled';
  });

  const todayBookings = bookings.filter((b) => {
    const start = new Date(b.periodStart);
    return start.toDateString() === today.toDateString() && b.status !== 'cancelled';
  });

  const upcomingBookings = bookings
    .filter((b) => {
      const start = new Date(b.periodStart);
      return start > today && b.status !== 'cancelled';
    })
    .slice(0, 5);

  const availableVehicles = vehicles.filter((v) => {
    const isActive = activeBookings.some((b) => b.vehicleId === v.id);
    return !isActive;
  });

  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const sharedBookings = bookings.filter((b) => b.shareWith && b.shareWith.length > 0);

  const statCards = [
    {
      title: 'Total Vehicles',
      value: vehicles.length,
      icon: <Car className="h-4 w-4" />,
      accent: 'bg-[#181d26]',
      textColor: 'text-[#181d26]',
    },
    {
      title: 'Available Now',
      value: availableVehicles.length,
      icon: <Car className="h-4 w-4" />,
      accent: 'bg-[#006400]',
      textColor: 'text-[#006400]',
    },
    {
      title: "Today's Bookings",
      value: todayBookings.length,
      icon: <Calendar className="h-4 w-4" />,
      accent: 'bg-[#1b61c9]',
      textColor: 'text-[#1b61c9]',
    },
    {
      title: 'Pending Approval',
      value: pendingBookings.length,
      icon: <Clock className="h-4 w-4" />,
      accent: 'bg-[#d9a441]',
      textColor: 'text-[#b45309]',
    },
    {
      title: 'Active Users',
      value: [...new Set(activeBookings.map((b) => b.userName))].length,
      icon: <Users className="h-4 w-4" />,
      accent: 'bg-[#0a2e0e]',
      textColor: 'text-[#0a2e0e]',
    },
    {
      title: 'Shared Rides',
      value: sharedBookings.length,
      icon: <AlertCircle className="h-4 w-4" />,
      accent: 'bg-[#aa2d00]',
      textColor: 'text-[#aa2d00]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid - surface-soft bg with hairline borders */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.title}
            className="bg-[#f8fafc] border border-[#dddddd] rounded-[10px] p-5 hover:bg-[#f0f2f5] transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[#41454d]">{stat.title}</span>
              <div className={`${stat.accent} p-1.5 rounded-[6px] text-white`}>{stat.icon}</div>
            </div>
            <p className="text-3xl font-normal text-[#181d26] leading-none">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Vehicle Status */}
        <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-medium text-[#181d26] flex items-center gap-2">
              <div className="h-6 w-6 rounded-[6px] bg-[#181d26] flex items-center justify-center">
                <Car className="h-3 w-3 text-[#ffffff]" />
              </div>
              Fleet Status
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="space-y-0 max-h-80 overflow-y-auto">
              {vehicles.length === 0 ? (
                <p className="text-sm text-[#41454d] text-center py-12">
                  No vehicles added yet. Go to Vehicles tab to add some.
                </p>
              ) : (
                vehicles.map((vehicle) => {
                  const isActive = activeBookings.some((b) => b.vehicleId === vehicle.id);
                  const activeBooking = activeBookings.find((b) => b.vehicleId === vehicle.id);
                  return (
                    <div
                      key={vehicle.id}
                      className="flex items-center justify-between py-3 border-b border-[#dddddd] last:border-b-0 hover:bg-[#f8fafc] -mx-1 px-1 rounded-[4px] transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#181d26]">{vehicle.name}</p>
                        {vehicle.licensePlate && (
                          <p className="text-xs text-[#41454d] mt-0.5">{vehicle.licensePlate}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {isActive && activeBooking && (
                          <span className="text-xs text-[#41454d] hidden sm:inline">
                            {activeBooking.userName}
                          </span>
                        )}
                        <Badge variant="outline" className={isActive ? getStatusColor('in-use') : getStatusColor(vehicle.status)}>
                          {isActive ? 'In Use' : vehicle.status}
                        </Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Today's & Upcoming Bookings */}
        <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-medium text-[#181d26] flex items-center gap-2">
              <div className="h-6 w-6 rounded-[6px] bg-[#1b61c9] flex items-center justify-center">
                <Calendar className="h-3 w-3 text-[#ffffff]" />
              </div>
              Upcoming Bookings
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="space-y-0 max-h-80 overflow-y-auto">
              {upcomingBookings.length === 0 ? (
                <p className="text-sm text-[#41454d] text-center py-12">
                  No upcoming bookings. Create one from the Bookings tab.
                </p>
              ) : (
                upcomingBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="py-3 border-b border-[#dddddd] last:border-b-0 hover:bg-[#f8fafc] -mx-1 px-1 rounded-[4px] transition-colors cursor-pointer"
                    onClick={() => {
                      useFleetStore.getState().setActiveTab('bookings');
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-[#181d26]">{booking.vehicle?.name || 'Unknown'}</p>
                      <Badge variant="outline" className={getBookingStatusColor(booking.status)}>
                        {booking.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#41454d]">
                      {booking.userName} &middot; {booking.purpose}
                    </p>
                    <p className="text-xs text-[#41454d] mt-1.5">
                      {new Date(booking.periodStart).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      —{' '}
                      {new Date(booking.periodEnd).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    {booking.shareWith && booking.shareWith.length > 0 && (
                      <div className="flex items-center gap-1 mt-1.5">
                        <Users className="h-3 w-3 text-[#aa2d00]" />
                        <span className="text-xs text-[#aa2d00] font-medium">
                          Shared with {booking.shareWith.length} person(s)
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
