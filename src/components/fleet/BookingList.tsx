'use client';

import { useState, useMemo } from 'react';
import { useFleetStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Search,
  Edit,
  Trash2,
  Share2,
  MoreHorizontal,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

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

const ITEMS_PER_PAGE = 10;

export default function BookingList() {
  const {
    bookings,
    vehicles,
    settings,
    deleteBooking,
    updateBooking,
    setEditingBooking,
    setShareDialogBooking,
    hydrate,
  } = useFleetStore();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [filterVehicle, setFilterVehicle] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let result = bookings;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (b) =>
          b.userName.toLowerCase().includes(q) ||
          b.purpose.toLowerCase().includes(q) ||
          b.remarks?.toLowerCase().includes(q) ||
          b.vehicle?.name.toLowerCase().includes(q)
      );
    }

    if (filterVehicle !== 'all') {
      result = result.filter((b) => b.vehicleId === filterVehicle);
    }

    if (filterStatus !== 'all') {
      result = result.filter((b) => b.status === filterStatus);
    }

    return result;
  }, [bookings, search, filterVehicle, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/bookings?id=${deleteId}`, { method: 'DELETE' });
      deleteBooking(deleteId);
      await hydrate();
      toast({ title: 'Deleted', description: 'Booking has been removed.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete.', variant: 'destructive' });
    }
    setDeleteId(null);
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await fetch('/api/bookings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      updateBooking(id, { status: newStatus });
      await hydrate();
      toast({ title: 'Updated', description: `Status changed to ${newStatus}.` });
    } catch {
      toast({ title: 'Error', description: 'Failed to update.', variant: 'destructive' });
    }
  };

  const handleExport = async () => {
    try {
      const res = await fetch('/api/export');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fleet-export-${format(new Date(), 'yyyy-MM-dd')}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'Exported', description: 'Fleet data exported as JSON.' });
    } catch {
      toast({ title: 'Error', description: 'Export failed.', variant: 'destructive' });
    }
  };

  return (
    <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
      <CardHeader className="pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CardTitle className="text-base font-medium text-[#181d26]">
            All Bookings
            <span className="text-sm font-normal text-[#41454d] ml-2">({filtered.length})</span>
          </CardTitle>
          <Button variant="outline" size="sm" className="rounded-[6px] border-[#dddddd] text-sm font-medium text-[#333840] hover:bg-[#f8fafc]">
            <Download className="h-4 w-4 mr-1" /> Export JSON
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-5 pt-0">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#41454d]" />
            <Input
              placeholder="Search bookings..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 h-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
            />
          </div>
          <div className="flex gap-2">
            <Select value={filterVehicle} onValueChange={(val) => { setFilterVehicle(val); setPage(1); }}>
              <SelectTrigger className="w-[140px] h-10 rounded-[6px] border-[#dddddd] text-sm">
                <SelectValue placeholder="Vehicle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Vehicles</SelectItem>
                {vehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={(val) => { setFilterStatus(val); setPage(1); }}>
              <SelectTrigger className="w-[130px] h-10 rounded-[6px] border-[#dddddd] text-sm">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {settings.statuses.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table - hairline dividers, clean header */}
        <div className="rounded-[10px] border border-[#dddddd] overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#f8fafc] hover:bg-[#f8fafc] border-b border-[#dddddd]">
                  <TableHead className="text-xs font-medium text-[#41454d]">Vehicle</TableHead>
                  <TableHead className="text-xs font-medium text-[#41454d]">User</TableHead>
                  <TableHead className="text-xs font-medium text-[#41454d]">Purpose</TableHead>
                  <TableHead className="text-xs font-medium text-[#41454d]">Period</TableHead>
                  <TableHead className="text-xs font-medium text-[#41454d]">Status</TableHead>
                  {settings.customColumns.map((col) => (
                    <TableHead key={col.id} className="text-xs font-medium text-[#41454d]">
                      {col.label}
                    </TableHead>
                  ))}
                  <TableHead className="text-xs font-medium text-[#41454d]">Share</TableHead>
                  <TableHead className="text-xs font-medium text-[#41454d] w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6 + settings.customColumns.length} className="text-center py-12 text-[#41454d] text-sm">
                      {bookings.length === 0
                        ? 'No bookings yet. Create your first booking above.'
                        : 'No bookings match your filters.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((booking) => (
                    <TableRow key={booking.id} className="border-b border-[#dddddd] last:border-b-0 hover:bg-[#f8fafc]">
                      <TableCell className="font-medium text-sm text-[#181d26]">
                        {booking.vehicle?.name || '—'}
                      </TableCell>
                      <TableCell className="text-sm text-[#333840]">{booking.userName}</TableCell>
                      <TableCell className="text-sm text-[#333840] max-w-[200px] truncate">{booking.purpose}</TableCell>
                      <TableCell className="text-xs text-[#333840]">
                        <div>{format(parseISO(booking.periodStart), 'MMM d, HH:mm')}</div>
                        <div className="text-[#41454d]">to {format(parseISO(booking.periodEnd), 'MMM d, HH:mm')}</div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button>
                              <Badge variant="outline" className={`${getBookingStatusColor(booking.status)} rounded-full px-2.5 text-xs font-medium cursor-pointer`}>
                                {booking.status}
                              </Badge>
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            {settings.statuses
                              .filter((s) => s !== booking.status)
                              .map((s) => (
                                <DropdownMenuItem key={s} onClick={() => handleStatusChange(booking.id, s)}>
                                  {s.charAt(0).toUpperCase() + s.slice(1)}
                                </DropdownMenuItem>
                              ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      {settings.customColumns.map((col) => (
                        <TableCell key={col.id} className="text-sm text-[#333840]">
                          {(booking.customFields as Record<string, string>)[col.key] || '—'}
                        </TableCell>
                      ))}
                      <TableCell>
                        {booking.shareWith && booking.shareWith.length > 0 ? (
                          <Badge variant="secondary" className="gap-1 text-xs bg-[#f8fafc] border border-[#dddddd] text-[#41454d]">
                            <Share2 className="h-3 w-3" />
                            {booking.shareWith.length}
                          </Badge>
                        ) : (
                          <span className="text-[#41454d] text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-[#41454d] hover:text-[#181d26] hover:bg-[#f8fafc]">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditingBooking(booking)}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setShareDialogBooking(booking)}>
                              <Share2 className="h-4 w-4 mr-2" /> Share
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-[#dddddd]" />
                            <DropdownMenuItem
                              className="text-[#b91c1c] focus:text-[#b91c1c]"
                              onClick={() => setDeleteId(booking.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-5">
            <p className="text-sm text-[#41454d]">
              Page {page} of {totalPages} ({filtered.length} results)
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-[6px] border-[#dddddd] text-[#333840] hover:bg-[#f8fafc]"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 rounded-[6px] border-[#dddddd] text-[#333840] hover:bg-[#f8fafc]"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="rounded-[12px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#181d26]">Delete Booking</AlertDialogTitle>
            <AlertDialogDescription className="text-[#41454d]">
              Are you sure? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-[6px] border-[#dddddd] text-[#333840] hover:bg-[#f8fafc]">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-[#b91c1c] text-[#ffffff] hover:bg-[#b91c1c]/90 rounded-[6px]">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
