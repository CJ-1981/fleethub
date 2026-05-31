'use client';

import { useState } from 'react';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Car, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function VehicleManager() {
  const { vehicles, settings, addVehicle, updateVehicle, deleteVehicle, updateSettings, hydrate } =
    useFleetStore();
  const { toast } = useToast();

  const [showDialog, setShowDialog] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    type: settings.vehicleTypes[0] || 'sedan',
    licensePlate: '',
    status: 'available',
    notes: '',
  });

  const openAdd = () => {
    setForm({ name: '', type: settings.vehicleTypes[0] || 'sedan', licensePlate: '', status: 'available', notes: '' });
    setEditId(null);
    setShowDialog(true);
  };

  const openEdit = (id: string) => {
    const v = vehicles.find((v) => v.id === id);
    if (v) {
      setForm({
        name: v.name,
        type: v.type,
        licensePlate: v.licensePlate || '',
        status: v.status,
        notes: v.notes || '',
      });
      setEditId(id);
      setShowDialog(true);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: 'Missing name', description: 'Vehicle name is required.', variant: 'destructive' });
      return;
    }

    try {
      if (editId) {
        await fetch('/api/vehicles', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editId, ...form }),
        });
        updateVehicle(editId, form);
        toast({ title: 'Updated', description: 'Vehicle updated successfully.' });
      } else {
        const res = await fetch('/api/vehicles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        const newVehicle = await res.json();
        addVehicle(newVehicle);
        toast({ title: 'Added', description: 'Vehicle added to fleet.' });
      }
      await hydrate();
      setShowDialog(false);
    } catch {
      toast({ title: 'Error', description: 'Failed to save vehicle.', variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await fetch(`/api/vehicles?id=${deleteId}`, { method: 'DELETE' });
      deleteVehicle(deleteId);
      await hydrate();
      toast({ title: 'Deleted', description: 'Vehicle removed from fleet.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete.', variant: 'destructive' });
    }
    setDeleteId(null);
  };

  return (
    <div className="space-y-8">
      <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
        <CardHeader className="pb-5">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-medium text-[#181d26]">Fleet Vehicles</CardTitle>
            <Button size="sm" className="rounded-[6px] font-medium text-sm" onClick={openAdd}>
              <Plus className="h-4 w-4 mr-1" /> Add Vehicle
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          {vehicles.length === 0 ? (
            <div className="text-center py-16 text-[#41454d]">
              <Car className="h-12 w-12 mx-auto mb-3 text-[#dddddd]" />
              <p className="text-sm">No vehicles yet. Click &quot;Add Vehicle&quot; to get started.</p>
            </div>
          ) : (
            <div className="rounded-[10px] border border-[#dddddd] overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f8fafc] hover:bg-[#f8fafc] border-b border-[#dddddd]">
                    <TableHead className="text-xs font-medium text-[#41454d]">Name</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d]">Type</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d]">License Plate</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d]">Status</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d]">Notes</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d] w-[80px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vehicles.map((v) => (
                    <TableRow key={v.id} className="border-b border-[#dddddd] last:border-b-0 hover:bg-[#f8fafc]">
                      <TableCell className="font-medium text-sm text-[#181d26]">{v.name}</TableCell>
                      <TableCell className="text-sm text-[#333840] capitalize">{v.type}</TableCell>
                      <TableCell className="text-sm text-[#333840]">{v.licensePlate || '—'}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            v.status === 'available'
                              ? 'bg-[#f8fafc] text-[#006400] border border-[#39bf45]/30 rounded-full px-2.5 text-xs font-medium'
                              : v.status === 'in-use'
                              ? 'bg-[#f8fafc] text-[#b45309] border border-[#d97706]/30 rounded-full px-2.5 text-xs font-medium'
                              : v.status === 'maintenance'
                              ? 'bg-[#f8fafc] text-[#b91c1c] border border-[#dc2626]/30 rounded-full px-2.5 text-xs font-medium'
                              : 'bg-[#f8fafc] text-[#41454d] border border-[#dddddd] rounded-full px-2.5 text-xs font-medium'
                          }
                        >
                          {v.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-[#41454d] max-w-[200px] truncate">
                        {v.notes || '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-[#41454d] hover:text-[#181d26] hover:bg-[#f8fafc]" onClick={() => openEdit(v.id)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-[#b91c1c] hover:bg-[#f8fafc]"
                            onClick={() => setDeleteId(v.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="rounded-[12px] p-6">
          <DialogHeader>
            <DialogTitle className="text-[#181d26] font-medium">{editId ? 'Edit Vehicle' : 'Add Vehicle'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333840]">Vehicle Name *</Label>
              <Input
                placeholder="e.g., Toyota Hilux #1"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="h-11 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#333840]">Type</Label>
                <Select value={form.type} onValueChange={(val) => setForm((p) => ({ ...p, type: val }))}>
                  <SelectTrigger className="w-full h-11 rounded-[6px] border-[#dddddd] text-sm focus:ring-[#458fff] focus:border-[#458fff]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {settings.vehicleTypes.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-medium text-[#333840]">Status</Label>
                <Select value={form.status} onValueChange={(val) => setForm((p) => ({ ...p, status: val }))}>
                  <SelectTrigger className="w-full h-11 rounded-[6px] border-[#dddddd] text-sm focus:ring-[#458fff] focus:border-[#458fff]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="in-use">In Use</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                    <SelectItem value="reserved">Reserved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333840]">License Plate</Label>
              <Input
                placeholder="e.g., ABC-1234"
                value={form.licensePlate}
                onChange={(e) => setForm((p) => ({ ...p, licensePlate: e.target.value }))}
                className="h-11 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-[#333840]">Notes</Label>
              <Textarea
                placeholder="Any vehicle notes..."
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                rows={2}
                className="rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff] resize-none"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDialog(false)} className="rounded-[6px] border-[#dddddd] text-[#333840] hover:bg-[#f8fafc]">
              Cancel
            </Button>
            <Button onClick={handleSave} className="rounded-[12px] font-medium">{editId ? 'Update' : 'Add Vehicle'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="rounded-[12px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#181d26]">Delete Vehicle</AlertDialogTitle>
            <AlertDialogDescription className="text-[#41454d]">
              This will also delete all bookings for this vehicle. This cannot be undone.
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
    </div>
  );
}
