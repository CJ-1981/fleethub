'use client';

import { useState, useEffect } from 'react';
import { useFleetStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CalendarIcon, Plus, Share2, AlertCircle, X, Info } from 'lucide-react';
import { format, isWithinInterval, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface BookingFormProps {
  onClose?: () => void;
}

export default function BookingForm({ onClose }: BookingFormProps) {
  const {
    vehicles,
    settings,
    addBooking,
    updateBooking,
    editingBooking,
    setEditingBooking,
    shareDialogBooking,
    setShareDialogBooking,
    bookings,
    hydrate,
  } = useFleetStore();
  const { toast } = useToast();

  const [form, setForm] = useState({
    vehicleId: '',
    userName: '',
    purpose: '',
    periodStart: '' as string,
    periodEnd: '' as string,
    status: 'pending',
    remarks: '',
    shareWith: [] as string[],
    shareNote: '',
    customFields: {} as Record<string, string>,
  });

  const [shareName, setShareName] = useState('');
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [existingBookingsForVehicle, setExistingBookingsForVehicle] = useState<
    Array<{ userName: string; periodStart: string; periodEnd: string; id: string }>
  >([]);

  const isEditing = !!editingBooking;

  useEffect(() => {
    if (editingBooking) {
      setForm({
        vehicleId: editingBooking.vehicleId,
        userName: editingBooking.userName,
        purpose: editingBooking.purpose,
        periodStart: editingBooking.periodStart,
        periodEnd: editingBooking.periodEnd,
        status: editingBooking.status,
        remarks: editingBooking.remarks || '',
        shareWith: editingBooking.shareWith || [],
        shareNote: editingBooking.shareNote || '',
        customFields: editingBooking.customFields || {},
      });
    }
  }, [editingBooking]);

  useEffect(() => {
    if (shareDialogBooking) {
      setForm((prev) => ({
        ...prev,
        vehicleId: shareDialogBooking.vehicleId,
        periodStart: shareDialogBooking.periodStart,
        periodEnd: shareDialogBooking.periodEnd,
      }));
      setShowSharePanel(true);
      setShareDialogBooking(null);
    }
  }, [shareDialogBooking, setShareDialogBooking]);

  useEffect(() => {
    if (!form.vehicleId || !form.periodStart || !form.periodEnd) {
      setConflictWarning(null);
      setExistingBookingsForVehicle([]);
      return;
    }

    const conflicts = bookings.filter((b) => {
      if (b.vehicleId !== form.vehicleId) return false;
      if (editingBooking && b.id === editingBooking.id) return false;
      if (b.status === 'cancelled' || b.status === 'returned') return false;

      const start = parseISO(b.periodStart);
      const end = parseISO(b.periodEnd);
      const newStart = parseISO(form.periodStart);
      const newEnd = parseISO(form.periodEnd);

      return isWithinInterval(newStart, { start, end }) || isWithinInterval(newEnd, { start, end });
    });

    if (conflicts.length > 0) {
      setConflictWarning(
        `This vehicle is already booked during this period by ${conflicts.map((c) => c.userName).join(', ')}.`
      );
      setExistingBookingsForVehicle(conflicts);
      setShowSharePanel(true);
    } else {
      setConflictWarning(null);
      setExistingBookingsForVehicle([]);
    }
  }, [form.vehicleId, form.periodStart, form.periodEnd, bookings, editingBooking]);

  const handleShare = () => {
    if (shareName.trim()) {
      setForm((prev) => ({
        ...prev,
        shareWith: [...prev.shareWith, shareName.trim()],
      }));
      setShareName('');
    }
  };

  const removeSharePerson = (index: number) => {
    setForm((prev) => ({
      ...prev,
      shareWith: prev.shareWith.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.vehicleId || !form.userName || !form.purpose || !form.periodStart || !form.periodEnd) {
      toast({ title: 'Missing fields', description: 'Please fill in all required fields.', variant: 'destructive' });
      return;
    }

    try {
      if (isEditing && editingBooking) {
        await fetch('/api/bookings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingBooking.id, ...form }),
        });
        toast({ title: 'Booking updated', description: 'The booking has been updated successfully.' });
        setEditingBooking(null);
      } else {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const newBooking = await res.json();
        addBooking({
          ...newBooking,
          customFields: typeof newBooking.customFields === 'string' ? JSON.parse(newBooking.customFields) : newBooking.customFields,
          shareWith: typeof newBooking.shareWith === 'string' ? JSON.parse(newBooking.shareWith) : newBooking.shareWith,
        });
        toast({ title: 'Booking created', description: 'Your booking has been submitted.' });
      }

      await hydrate();
      resetForm();
      onClose?.();
    } catch {
      toast({ title: 'Error', description: 'Failed to save booking.', variant: 'destructive' });
    }
  };

  const resetForm = () => {
    setForm({
      vehicleId: '',
      userName: '',
      purpose: '',
      periodStart: '',
      periodEnd: '',
      status: 'pending',
      remarks: '',
      shareWith: [],
      shareNote: '',
      customFields: {},
    });
    setShowSharePanel(false);
    setConflictWarning(null);
    setEditingBooking(null);
  };

  const selectedVehicle = vehicles.find((v) => v.id === form.vehicleId);
  const availableVehicles = vehicles.length > 0 ? vehicles : [];

  return (
    <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
      <CardHeader className="pb-5">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium text-[#181d26]">
            {isEditing ? 'Edit Booking' : showSharePanel ? 'Share a Ride' : 'New Booking'}
          </CardTitle>
          {isEditing && (
            <Button variant="ghost" size="sm" className="text-[#41454d] hover:text-[#181d26] hover:bg-[#f8fafc]" onClick={() => { resetForm(); onClose?.(); }}>
              <X className="h-4 w-4 mr-1" /> Cancel Edit
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {conflictWarning && (
          <Alert className="mb-5 border-[#d97706]/30 bg-[#f8fafc]">
            <AlertCircle className="h-4 w-4 text-[#b45309]" />
            <AlertDescription className="text-[#b45309] text-sm">
              <strong>Schedule Conflict:</strong> {conflictWarning}
              <div className="mt-2">
                <p className="text-xs mb-1 text-[#41454d]">Existing bookings you could share with:</p>
                {existingBookingsForVehicle.map((eb) => (
                  <div key={eb.id} className="text-xs bg-[#ffffff] rounded-[6px] p-2 mb-1 border border-[#dddddd] flex items-center justify-between">
                    <span className="text-[#333840]">
                      <strong>{eb.userName}</strong>:{' '}
                      {format(parseISO(eb.periodStart), 'MMM d, HH:mm')} - {format(parseISO(eb.periodEnd), 'MMM d, HH:mm')}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 text-xs ml-2 border-[#d97706]/40 text-[#b45309] hover:bg-[#f5e9d4] rounded-[6px]"
                      onClick={() => handleShareFor(eb.userName)}
                    >
                      <Share2 className="h-3 w-3 mr-1" /> Share
                    </Button>
                  </div>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Vehicle Selection */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333840]">Vehicle *</Label>
            <Select value={form.vehicleId} onValueChange={(val) => setForm((p) => ({ ...p, vehicleId: val }))}>
              <SelectTrigger className="w-full h-11 rounded-[6px] border-[#dddddd] text-sm focus:ring-[#458fff] focus:border-[#458fff]">
                <SelectValue placeholder="Select a vehicle" />
              </SelectTrigger>
              <SelectContent>
                {availableVehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name} {v.licensePlate ? `(${v.licensePlate})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* User Name */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333840]">User Name *</Label>
            <Input
              placeholder="Your name"
              value={form.userName}
              onChange={(e) => setForm((p) => ({ ...p, userName: e.target.value }))}
              className="h-11 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
            />
          </div>

          {/* Purpose */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333840]">Purpose *</Label>
            <Input
              placeholder="e.g., Client meeting, Site visit"
              value={form.purpose}
              onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
              className="h-11 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
            />
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333840]">Start Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full h-11 justify-start text-left font-normal rounded-[6px] border-[#dddddd] text-sm hover:bg-[#f8fafc]',
                      !form.periodStart && 'text-[#41454d]'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {form.periodStart ? format(parseISO(form.periodStart), 'PPP HH:mm') : 'Pick start date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={form.periodStart ? parseISO(form.periodStart) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        const time = form.periodStart ? format(parseISO(form.periodStart), 'HH:mm') : '09:00';
                        setForm((p) => ({
                          ...p,
                          periodStart: `${format(date, 'yyyy-MM-dd')}T${time}:00`,
                          periodEnd: p.periodEnd || `${format(date, 'yyyy-MM-dd')}T17:00:00`,
                        }));
                      }
                    }}
                  />
                  <div className="p-3 border-t border-[#dddddd]">
                    <Label className="text-xs font-medium text-[#41454d]">Time</Label>
                    <Input
                      type="time"
                      value={form.periodStart ? format(parseISO(form.periodStart), 'HH:mm') : '09:00'}
                      onChange={(e) => {
                        const date = form.periodStart ? format(parseISO(form.periodStart), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');
                        setForm((p) => ({ ...p, periodStart: `${date}T${e.target.value}:00` }));
                      }}
                      className="h-9 rounded-[6px] border-[#dddddd] text-sm mt-1"
                    />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333840]">End Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full h-11 justify-start text-left font-normal rounded-[6px] border-[#dddddd] text-sm hover:bg-[#f8fafc]',
                      !form.periodEnd && 'text-[#41454d]'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {form.periodEnd ? format(parseISO(form.periodEnd), 'PPP HH:mm') : 'Pick end date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={form.periodEnd ? parseISO(form.periodEnd) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        const time = form.periodEnd ? format(parseISO(form.periodEnd), 'HH:mm') : '17:00';
                        setForm((p) => ({ ...p, periodEnd: `${format(date, 'yyyy-MM-dd')}T${time}:00` }));
                      }
                    }}
                  />
                  <div className="p-3 border-t border-[#dddddd]">
                    <Label className="text-xs font-medium text-[#41454d]">Time</Label>
                    <Input
                      type="time"
                      value={form.periodEnd ? format(parseISO(form.periodEnd), 'HH:mm') : '17:00'}
                      onChange={(e) => {
                        const date = form.periodEnd ? format(parseISO(form.periodEnd), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd');
                        setForm((p) => ({ ...p, periodEnd: `${date}T${e.target.value}:00` }));
                      }}
                      className="h-9 rounded-[6px] border-[#dddddd] text-sm mt-1"
                    />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333840]">Status</Label>
            <Select value={form.status} onValueChange={(val) => setForm((p) => ({ ...p, status: val }))}>
              <SelectTrigger className="w-full h-11 rounded-[6px] border-[#dddddd] text-sm focus:ring-[#458fff] focus:border-[#458fff]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {settings.statuses.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom Fields */}
          {settings.customColumns.map((col) => (
            <div key={col.id} className="space-y-2">
              <Label className="text-sm font-medium text-[#333840]">{col.label}</Label>
              {col.type === 'select' && col.options ? (
                <Select
                  value={form.customFields[col.key] || ''}
                  onValueChange={(val) => setForm((p) => ({ ...p, customFields: { ...p.customFields, [col.key]: val } }))}
                >
                  <SelectTrigger className="w-full h-11 rounded-[6px] border-[#dddddd] text-sm focus:ring-[#458fff] focus:border-[#458fff]">
                    <SelectValue placeholder={`Select ${col.label.toLowerCase()}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {col.options.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : col.type === 'date' ? (
                <Input
                  type="date"
                  value={form.customFields[col.key] || ''}
                  onChange={(e) => setForm((p) => ({ ...p, customFields: { ...p.customFields, [col.key]: e.target.value } }))}
                  className="h-11 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                />
              ) : (
                <Input
                  type={col.type === 'number' ? 'number' : 'text'}
                  placeholder={`Enter ${col.label.toLowerCase()}`}
                  value={form.customFields[col.key] || ''}
                  onChange={(e) => setForm((p) => ({ ...p, customFields: { ...p.customFields, [col.key]: e.target.value } }))}
                  className="h-11 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                />
              )}
            </div>
          ))}

          {/* Remarks */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-[#333840]">Remarks</Label>
            <Textarea
              placeholder="Any additional notes..."
              value={form.remarks}
              onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))}
              rows={2}
              className="rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff] resize-none"
            />
          </div>

          {/* Share Panel */}
          {!showSharePanel && (
            <Button
              type="button"
              variant="outline"
              className="w-full border-dashed border-[#dddddd] rounded-[6px] text-sm font-medium text-[#41454d] hover:bg-[#f8fafc] hover:border-[#181d26] hover:text-[#181d26]"
              onClick={() => setShowSharePanel(true)}
            >
              <Share2 className="h-4 w-4 mr-2" /> Add Share / Carpool
            </Button>
          )}

          {showSharePanel && (
            <div className="border border-[#dddddd] rounded-[10px] p-5 space-y-4 bg-[#f5e9d4]/40">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-[#aa2d00]" />
                  <Label className="text-sm font-medium text-[#aa2d00]">Share / Carpool</Label>
                </div>
                <Button type="button" variant="ghost" size="sm" className="text-[#41454d] hover:text-[#181d26] hover:bg-[#ffffff]" onClick={() => setShowSharePanel(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-[#41454d]">
                <Info className="h-3 w-3 inline mr-1" />
                Add people who can share this ride with you.
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="Person's name to share with"
                  value={shareName}
                  onChange={(e) => setShareName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleShare();
                    }
                  }}
                  className="h-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                />
                <Button type="button" variant="secondary" size="sm" className="rounded-[6px] bg-[#ffffff] border border-[#dddddd] text-[#181d26] hover:bg-[#f8fafc] font-medium" onClick={handleShare} disabled={!shareName.trim()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {form.shareWith.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.shareWith.map((name, i) => (
                    <Badge key={i} variant="secondary" className="gap-1 bg-[#ffffff] border border-[#dddddd] text-[#333840] text-xs font-medium">
                      {name}
                      <button onClick={() => removeSharePerson(i)} className="ml-1 hover:text-[#b91c1c]">
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <Textarea
                placeholder="Share note (optional) - e.g., 'Meeting at office lobby at 8:45'"
                value={form.shareNote}
                onChange={(e) => setForm((p) => ({ ...p, shareNote: e.target.value }))}
                rows={2}
                className="rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff] resize-none"
              />
            </div>
          )}

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <Button type="submit" className="flex-1 rounded-[12px] h-11 text-sm font-medium">
              {isEditing ? 'Update Booking' : 'Create Booking'}
            </Button>
            <Button type="button" variant="outline" className="rounded-[12px] h-11 text-sm font-medium border-[#dddddd] hover:bg-[#f8fafc]" onClick={() => { resetForm(); onClose?.(); }}>
              Clear
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );

  function handleShareFor(existingUserName: string) {
    if (!form.shareWith.includes(existingUserName)) {
      setForm((prev) => ({ ...prev, shareWith: [...prev.shareWith, existingUserName] }));
    }
    toast({ title: 'Share added', description: `${existingUserName} has been added to your share list.` });
  }
}
