'use client';

import { useState, useEffect } from 'react';
import { useFleetStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Plus, Trash2, Settings, Tag, Columns3, Car, Type, CloudUpload, CloudDownload, RefreshCw, ExternalLink, CheckCircle2, AlertCircle, CloudOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';
import type { CustomColumn } from '@/lib/types';

export default function SettingsPanel() {
  const { settings, setSettings, updateSettings, hydrate } = useFleetStore();
  const { toast } = useToast();

  // Status settings
  const [newStatus, setNewStatus] = useState('');

  // Vehicle type settings
  const [newVehicleType, setNewVehicleType] = useState('');

  // Custom columns
  const [showAddColumn, setShowAddColumn] = useState(false);
  const [columnForm, setColumnForm] = useState({
    label: '',
    key: '',
    type: 'text' as CustomColumn['type'],
    options: '',
  });

  // OneDrive sync state
  const [oneDriveStatus, setOneDriveStatus] = useState<{
    connected: boolean;
    fileExists: boolean;
    lastModified?: string;
    webUrl?: string;
    message?: string;
  } | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [pullLoading, setPullLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const checkOneDriveStatus = async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/onedrive/sync');
      const data = await res.json();
      setOneDriveStatus(data);
    } catch {
      setOneDriveStatus({ connected: false, fileExists: false });
    } finally {
      setStatusLoading(false);
    }
  };

  const handlePushToOneDrive = async () => {
    setSyncLoading(true);
    try {
      const res = await fetch('/api/onedrive/sync', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast({ title: 'Synced to OneDrive', description: data.message });
        setOneDriveStatus({
          connected: true,
          fileExists: true,
          lastModified: data.lastModified,
          webUrl: data.webUrl,
        });
      } else {
        toast({ title: 'Sync Failed', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'OneDrive sync failed.', variant: 'destructive' });
    } finally {
      setSyncLoading(false);
    }
  };

  const handlePullFromOneDrive = async () => {
    setPullLoading(true);
    try {
      const res = await fetch('/api/onedrive/pull', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast({ title: 'Pulled from OneDrive', description: data.message });
        await hydrate();
      } else {
        toast({ title: 'Pull Failed', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'OneDrive pull failed.', variant: 'destructive' });
    } finally {
      setPullLoading(false);
    }
  };

  // Check OneDrive status on mount
  useEffect(() => {
    checkOneDriveStatus();
  }, []);

  const handleSaveAll = async () => {
    try {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      await hydrate();
      toast({ title: 'Saved', description: 'All settings have been updated.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to save settings.', variant: 'destructive' });
    }
  };

  const addStatus = () => {
    const val = newStatus.trim().toLowerCase();
    if (val && !settings.statuses.includes(val)) {
      updateSettings({ statuses: [...settings.statuses, val] });
      setNewStatus('');
    }
  };

  const removeStatus = (status: string) => {
    updateSettings({ statuses: settings.statuses.filter((s) => s !== status) });
  };

  const addVehicleType = () => {
    const val = newVehicleType.trim().toLowerCase();
    if (val && !settings.vehicleTypes.includes(val)) {
      updateSettings({ vehicleTypes: [...settings.vehicleTypes, val] });
      setNewVehicleType('');
    }
  };

  const removeVehicleType = (type: string) => {
    updateSettings({ vehicleTypes: settings.vehicleTypes.filter((t) => t !== type) });
  };

  const addCustomColumn = () => {
    if (!columnForm.label.trim() || !columnForm.key.trim()) {
      toast({ title: 'Missing fields', description: 'Label and Key are required.', variant: 'destructive' });
      return;
    }

    const key = columnForm.key.trim().replace(/\s+/g, '_').toLowerCase();
    const newCol: CustomColumn = {
      id: uuidv4(),
      key,
      label: columnForm.label.trim(),
      type: columnForm.type,
      options: columnForm.type === 'select' ? columnForm.options.split(',').map((o) => o.trim()).filter(Boolean) : undefined,
    };

    updateSettings({ customColumns: [...settings.customColumns, newCol] });
    setColumnForm({ label: '', key: '', type: 'text', options: '' });
    setShowAddColumn(false);
    toast({ title: 'Column added', description: `"${newCol.label}" will appear in booking forms and lists.` });
  };

  const removeCustomColumn = (id: string) => {
    updateSettings({ customColumns: settings.customColumns.filter((c) => c.id !== id) });
  };

  return (
    <div className="space-y-8">
      {/* Booking Statuses */}
      <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
        <CardHeader className="pb-5">
          <CardTitle className="text-base font-medium text-[#181d26] flex items-center gap-2">
            <div className="h-6 w-6 rounded-[6px] bg-[#aa2d00] flex items-center justify-center">
              <Tag className="h-3 w-3 text-[#ffffff]" />
            </div>
            Booking Statuses
          </CardTitle>
          <p className="text-sm text-[#41454d]">
            Configure the available booking status options that appear in forms and filters.
          </p>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="flex flex-wrap gap-2 mb-4">
            {settings.statuses.map((status) => (
              <Badge key={status} variant="secondary" className="gap-1 capitalize bg-[#f8fafc] border border-[#dddddd] text-[#333840] text-xs font-medium px-3 py-1">
                {status}
                <button
                  onClick={() => removeStatus(status)}
                  className="ml-1 hover:text-[#b91c1c] transition-colors"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="New status (e.g., approved)"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStatus())}
              className="max-w-[200px] h-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
            />
            <Button variant="outline" size="sm" onClick={addStatus} disabled={!newStatus.trim()} className="rounded-[6px] border-[#dddddd] text-sm font-medium text-[#333840] hover:bg-[#f8fafc]">
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Vehicle Types */}
      <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
        <CardHeader className="pb-5">
          <CardTitle className="text-base font-medium text-[#181d26] flex items-center gap-2">
            <div className="h-6 w-6 rounded-[6px] bg-[#0a2e0e] flex items-center justify-center">
              <Car className="h-3 w-3 text-[#ffffff]" />
            </div>
            Vehicle Types
          </CardTitle>
          <p className="text-sm text-[#41454d]">
            Manage the vehicle type categories available when adding vehicles.
          </p>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="flex flex-wrap gap-2 mb-4">
            {settings.vehicleTypes.map((type) => (
              <Badge key={type} variant="secondary" className="gap-1 capitalize bg-[#f8fafc] border border-[#dddddd] text-[#333840] text-xs font-medium px-3 py-1">
                {type}
                <button
                  onClick={() => removeVehicleType(type)}
                  className="ml-1 hover:text-[#b91c1c] transition-colors"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="New type (e.g., truck)"
              value={newVehicleType}
              onChange={(e) => setNewVehicleType(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addVehicleType())}
              className="max-w-[200px] h-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
            />
            <Button variant="outline" size="sm" onClick={addVehicleType} disabled={!newVehicleType.trim()} className="rounded-[6px] border-[#dddddd] text-sm font-medium text-[#333840] hover:bg-[#f8fafc]">
              <Plus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Custom Columns */}
      <Card className="border border-[#dddddd] shadow-none rounded-[10px]">
        <CardHeader className="pb-5">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-medium text-[#181d26] flex items-center gap-2">
                <div className="h-6 w-6 rounded-[6px] bg-[#181d26] flex items-center justify-center">
                  <Columns3 className="h-3 w-3 text-[#ffffff]" />
                </div>
                Custom Fields
              </CardTitle>
              <p className="text-sm text-[#41454d] mt-1">
                Add extra fields to booking forms and the booking list table.
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowAddColumn(!showAddColumn)}
              className="rounded-[6px] border-[#dddddd] text-sm font-medium text-[#333840] hover:bg-[#f8fafc]"
            >
              <Plus className="h-4 w-4 mr-1" /> Add Field
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          {showAddColumn && (
            <div className="border border-[#dddddd] rounded-[10px] p-5 mb-5 bg-[#f8fafc] space-y-4">
              <h4 className="text-sm font-medium text-[#181d26]">New Custom Field</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-[#41454d]">Field Label *</Label>
                  <Input
                    placeholder="e.g., Department"
                    value={columnForm.label}
                    onChange={(e) => setColumnForm((p) => ({ ...p, label: e.target.value }))}
                    className="h-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-[#41454d]">Field Key *</Label>
                  <Input
                    placeholder="e.g., department (auto-lowercased)"
                    value={columnForm.key}
                    onChange={(e) => setColumnForm((p) => ({ ...p, key: e.target.value }))}
                    className="h-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-medium text-[#41454d]">Field Type</Label>
                <Select
                  value={columnForm.type}
                  onValueChange={(val) => setColumnForm((p) => ({ ...p, type: val as CustomColumn['type'] }))}
                >
                  <SelectTrigger className="w-[200px] h-10 rounded-[6px] border-[#dddddd] text-sm focus:ring-[#458fff] focus:border-[#458fff]">
                    <Type className="h-4 w-4 mr-2 text-[#41454d]" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="select">Dropdown Select</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {columnForm.type === 'select' && (
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-[#41454d]">Options (comma-separated)</Label>
                  <Input
                    placeholder="e.g., Sales, Engineering, HR"
                    value={columnForm.options}
                    onChange={(e) => setColumnForm((p) => ({ ...p, options: e.target.value }))}
                    className="h-10 rounded-[6px] border-[#dddddd] text-sm focus-visible:ring-[#458fff] focus-visible:border-[#458fff]"
                  />
                </div>
              )}
              <div className="flex gap-2">
                <Button size="sm" onClick={addCustomColumn} className="rounded-[6px] font-medium text-sm">
                  Add Field
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowAddColumn(false)} className="text-[#41454d] hover:text-[#181d26]">
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {settings.customColumns.length === 0 ? (
            <p className="text-sm text-[#41454d] text-center py-8">
              No custom fields defined. Add one above to extend your booking form.
            </p>
          ) : (
            <div className="rounded-[10px] border border-[#dddddd] overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f8fafc] hover:bg-[#f8fafc] border-b border-[#dddddd]">
                    <TableHead className="text-xs font-medium text-[#41454d]">Label</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d]">Key</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d]">Type</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d]">Options</TableHead>
                    <TableHead className="text-xs font-medium text-[#41454d] w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {settings.customColumns.map((col) => (
                    <TableRow key={col.id} className="border-b border-[#dddddd] last:border-b-0 hover:bg-[#f8fafc]">
                      <TableCell className="font-medium text-sm text-[#181d26]">{col.label}</TableCell>
                      <TableCell className="text-sm font-mono text-[#41454d]">{col.key}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs capitalize bg-[#f8fafc] border border-[#dddddd] text-[#333840] rounded-full px-2.5">
                          {col.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-[#41454d]">
                        {col.options ? col.options.join(', ') : '—'}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#b91c1c] hover:bg-[#f8fafc]"
                          onClick={() => removeCustomColumn(col.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* OneDrive Sync - surface-soft bg */}
      <Card className="border border-[#dddddd] shadow-none rounded-[10px] bg-[#f8fafc]">
        <CardHeader className="pb-5">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-medium text-[#181d26] flex items-center gap-2">
                <div className="h-6 w-6 rounded-[6px] bg-[#1b61c9] flex items-center justify-center">
                  <CloudUpload className="h-3 w-3 text-[#ffffff]" />
                </div>
                OneDrive Sync
              </CardTitle>
              <p className="text-sm text-[#41454d] mt-1">
                Push fleet data to OneDrive for team sharing, or pull data from a shared file.
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-[#41454d] hover:text-[#181d26] hover:bg-[#ffffff]"
              onClick={checkOneDriveStatus}
              disabled={statusLoading}
            >
              <RefreshCw className={cn('h-4 w-4', statusLoading && 'animate-spin')} />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          {/* Status */}
          <div className="mb-5">
            {oneDriveStatus === null && statusLoading ? (
              <div className="flex items-center gap-2 text-sm text-[#41454d]">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Checking OneDrive connection...
              </div>
            ) : !oneDriveStatus?.connected ? (
              <div className="flex items-center gap-3 text-sm text-[#b45309] bg-[#f5e9d4]/50 rounded-[10px] p-4 border border-[#d9a441]/20">
                <CloudOff className="h-4 w-4 flex-shrink-0" />
                <span>
                  <strong>Not connected.</strong> Sign in with Microsoft SSO to enable OneDrive sync.
                  Set <code className="text-xs bg-[#ffffff] px-1.5 py-0.5 rounded-[4px] border border-[#dddddd]">AZURE_AD_*</code> env variables.
                </span>
              </div>
            ) : oneDriveStatus.fileExists ? (
              <div className="flex items-center gap-3 text-sm text-[#006400] bg-[#a8d8c4]/20 rounded-[10px] p-4 border border-[#39bf45]/20">
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
                <div className="flex-1">
                  <strong>Connected</strong>
                  {oneDriveStatus.lastModified && (
                    <span className="text-xs text-[#41454d] ml-2">
                      Last sync: {new Date(oneDriveStatus.lastModified).toLocaleString()}
                    </span>
                  )}
                </div>
                {oneDriveStatus.webUrl && (
                  <a
                    href={oneDriveStatus.webUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#1b61c9] hover:text-[#1a3866] flex items-center gap-1"
                  >
                    Open in OneDrive <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 text-sm text-[#254fad] bg-[#ffffff] rounded-[10px] p-4 border border-[#458fff]/20">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{oneDriveStatus.message || 'Connected, but no data file found yet. Push your first sync below.'}</span>
              </div>
            )}
          </div>

          {/* Sync Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1 gap-2 rounded-[6px] border-[#dddddd] text-sm font-medium text-[#333840] hover:bg-[#ffffff]"
              onClick={handlePushToOneDrive}
              disabled={syncLoading || !oneDriveStatus?.connected}
            >
              {syncLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              Push to OneDrive
            </Button>
            <Button
              variant="outline"
              className="flex-1 gap-2 rounded-[6px] border-[#dddddd] text-sm font-medium text-[#333840] hover:bg-[#ffffff]"
              onClick={handlePullFromOneDrive}
              disabled={pullLoading || !oneDriveStatus?.connected}
            >
              {pullLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <CloudDownload className="h-4 w-4" />
              )}
              Pull from OneDrive
            </Button>
          </div>

          <p className="text-xs text-[#41454d] mt-4">
            Data is stored as <code className="bg-[#ffffff] px-1.5 py-0.5 rounded-[4px] border border-[#dddddd]">fleet-data.json</code> in your OneDrive{' '}
            <code className="bg-[#ffffff] px-1.5 py-0.5 rounded-[4px] border border-[#dddddd]">FleetHub</code> folder.
            Configure folder/file names via <code className="bg-[#ffffff] px-1.5 py-0.5 rounded-[4px] border border-[#dddddd]">ONEDRIVE_FOLDER</code> and{' '}
            <code className="bg-[#ffffff] px-1.5 py-0.5 rounded-[4px] border border-[#dddddd]">ONEDRIVE_FILENAME</code> env variables.
          </p>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSaveAll} className="min-w-[140px] rounded-[12px] h-11 text-sm font-medium">
          <Settings className="h-4 w-4 mr-2" /> Save All Settings
        </Button>
      </div>
    </div>
  );
}
