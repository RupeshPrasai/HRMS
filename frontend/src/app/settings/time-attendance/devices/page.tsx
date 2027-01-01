'use client';

import { FormEvent, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { DEVICE_STATUS_LABEL, HEALTH, TIMEZONES, clockText, formatTime, useAttendanceScope } from '@/lib/attendance';
import ActionButtons from '@/components/ActionButtons';
import DataTable from '@/components/DataTable';
import DeviceWarnings from '@/components/DeviceWarnings';

interface Device {
  id: string;
  company_id: string;
  name: string;
  location: { id: string; name: string } | null;
  ip_address: string;
  port: number;
  serial_number: string | null;
  push_allowed_ips: string | null;
  timezone: string;
  sync_interval_minutes: number;
  timeout_seconds: number;
  is_active: boolean;
  status: string;
  comm_key_set: boolean;
  last_connected_at: string | null;
  last_sync_at: string | null;
  health: string;
  clock_wrong: boolean;
  clock_offset_seconds: number | null;
  clock_checked_at: string | null;
}

interface Form {
  name: string;
  location_id: string;
  ip_address: string;
  port: string;
  serial_number: string;
  comm_key: string;
  push_allowed_ips: string;
  timezone: string;
  sync_interval_minutes: string;
  timeout_seconds: string;
  is_active: boolean;
}

const blankForm = (): Form => ({
  name: '',
  location_id: '',
  ip_address: '',
  port: '4370',
  serial_number: '',
  comm_key: '',
  push_allowed_ips: '',
  timezone: 'Asia/Kathmandu',
  sync_interval_minutes: '5',
  timeout_seconds: '5',
  is_active: true,
});

const formFromDevice = (d: Device): Form => ({
  name: d.name,
  location_id: d.location?.id ?? '',
  ip_address: d.ip_address,
  port: String(d.port),
  serial_number: d.serial_number ?? '',
  comm_key: '',
  push_allowed_ips: d.push_allowed_ips ?? '',
  timezone: d.timezone,
  sync_interval_minutes: String(d.sync_interval_minutes),
  timeout_seconds: String(d.timeout_seconds),
  is_active: d.is_active,
});

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const label = 'block text-sm font-medium text-gray-700 mb-1';

export default function AttendanceDevicesPage() {
  const scope = useAttendanceScope();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<{ editing: Device | null } | null>(null);
  const [form, setForm] = useState<Form>(blankForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = () => {
    if (!scope.companyId) {
      setDevices([]);
      return;
    }
    if (!devices.length) setLoading(true);
    apiClient
      .getAttendanceDevices(scope.companyId)
      .then((res) => setDevices(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load devices')))
      .finally(() => setLoading(false));
  };

  // Health changes on its own, so the list is read again each minute.
  useEffect(() => {
    const timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const openNew = () => {
    setForm({ ...blankForm(), location_id: scope.locations[0]?.id ?? '' });
    setFormError('');
    setPanel({ editing: null });
  };

  const openEdit = (d: Device) => {
    setForm(formFromDevice(d));
    setFormError('');
    setPanel({ editing: d });
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!scope.companyId) return;
    const port = Number(form.port);
    const sync = Number(form.sync_interval_minutes);
    const timeout = Number(form.timeout_seconds);
    if (!form.name.trim()) return setFormError('Enter a device name.');
    if (!form.ip_address.trim()) return setFormError('Enter the device IP address.');
    if (!Number.isInteger(port) || port < 1 || port > 65535) return setFormError('Port must be between 1 and 65535.');
    if (!Number.isInteger(sync) || sync < 1 || sync > 60) return setFormError('Sync interval must be 1 to 60 minutes.');
    if (!Number.isInteger(timeout) || timeout < 1 || timeout > 60) return setFormError('Timeout must be 1 to 60 seconds.');

    // Blank comm key on edit means "keep the saved key". Only a typed value is sent.
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      location_id: form.location_id,
      ip_address: form.ip_address.trim(),
      port,
      serial_number: form.serial_number.trim(),
      timezone: form.timezone,
      push_allowed_ips: form.push_allowed_ips.trim(),
      sync_interval_minutes: sync,
      timeout_seconds: timeout,
      is_active: form.is_active,
    };
    if (form.comm_key.trim()) payload.comm_key = form.comm_key.trim();

    setSaving(true);
    setFormError('');
    try {
      if (panel?.editing) await apiClient.updateAttendanceDevice(panel.editing.id, payload);
      else await apiClient.createAttendanceDevice({ ...payload, company_id: scope.companyId });
      setPanel(null);
      load();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save the device'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Devices & connections</h2>
          <p className="text-gray-600 mt-1">Attendance devices on each branch's network. Their comm keys are stored encrypted and never shown again.</p>
        </div>
        <button
          onClick={openNew}
          disabled={!scope.companyId}
          className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50"
        >
          + Add device
        </button>
      </div>

      {(scope.hint || scope.error || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {scope.error || error || scope.hint}
        </div>
      )}

      {panel && (
        <form onSubmit={save} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
          <h3 className="text-lg font-bold text-gray-900">{panel.editing ? `Edit ${panel.editing.name}` : 'New device'}</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={label}>Device name</label>
              <input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="HO entrance K40" />
            </div>
            <div>
              <label className={label}>Branch</label>
              <select className={input} value={form.location_id} onChange={(e) => set('location_id', e.target.value)}>
                <option value="">No branch</option>
                {scope.locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>IP address</label>
              <input className={input} value={form.ip_address} onChange={(e) => set('ip_address', e.target.value)} placeholder="192.168.1.201" />
            </div>
            <div>
              <label className={label}>Port</label>
              <input className={input} inputMode="numeric" value={form.port} onChange={(e) => set('port', e.target.value)} />
            </div>
            <div>
              <label className={label}>Device serial number</label>
              <input className={input} value={form.serial_number} onChange={(e) => set('serial_number', e.target.value)} placeholder="Read from the device when checked" />
            </div>
            <div>
              <label className={label}>Comm key</label>
              <input
                type="password"
                autoComplete="new-password"
                className={input}
                value={form.comm_key}
                onChange={(e) => set('comm_key', e.target.value)}
                placeholder={panel.editing?.comm_key_set ? 'Saved. Type to replace' : 'Blank means 0 (device default)'}
              />
            </div>
            <div>
              <label className={label}>Timezone</label>
              <select className={input} value={form.timezone} onChange={(e) => set('timezone', e.target.value)}>
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={label}>Sync every (min)</label>
                <input className={input} inputMode="numeric" value={form.sync_interval_minutes} onChange={(e) => set('sync_interval_minutes', e.target.value)} />
              </div>
              <div>
                <label className={label}>Timeout (s)</label>
                <input className={input} inputMode="numeric" value={form.timeout_seconds} onChange={(e) => set('timeout_seconds', e.target.value)} />
              </div>
            </div>
          </div>

          <div>
            <label className={label}>Direct push: allowed IP addresses</label>
            <input className={input} value={form.push_allowed_ips} onChange={(e) => set('push_allowed_ips', e.target.value)} placeholder="Blank = off. Example: 203.0.113.7" />
            <p className="text-xs text-gray-500 mt-1">
              Only for a device that sends records to HRMS itself (Comm, Cloud Server Setting). Enter the address HRMS sees it
              coming from, usually the branch&apos;s public IP. Needs the serial number above.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            Active (sync on)
          </label>

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          <div className="flex justify-between items-center pt-2 border-t border-gray-200">
            <button
              type="button"
              disabled
              title="Needs the Windows connector, which is not installed yet"
              className="px-4 py-2 rounded-md border border-gray-300 text-gray-400 text-sm cursor-not-allowed"
            >
              Test connection
            </button>
            <div className="flex gap-3">
              <button type="button" onClick={() => setPanel(null)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
                {saving ? 'Saving…' : 'Save device'}
              </button>
            </div>
          </div>
          <p className="text-xs text-gray-500">A connector reads the devices of its own branch, so choose the branch. Syncing starts within a few minutes of saving.</p>
        </form>
      )}

      <DeviceWarnings companyId={scope.companyId} />

      <DataTable
        rows={devices}
        rowKey={(d) => d.id}
        loading={loading}
        empty={scope.companyId ? 'No devices yet. Add one to start.' : 'Choose a company to see its devices.'}
        columns={[
          { header: 'Name', sortValue: (d) => d.name, className: 'font-semibold text-gray-900', cell: (d) => d.name },
          { header: 'Branch', sortValue: (d) => d.location?.name ?? '', cell: (d) => d.location?.name ?? '—' },
          { header: 'Address', sortValue: (d) => `${d.ip_address}:${d.port}`, cell: (d) => `${d.ip_address}:${d.port}` },
          { header: 'Serial', sortValue: (d) => d.serial_number || '', cell: (d) => d.serial_number || '—' },
          { header: 'Comm key', cell: (d) => (d.comm_key_set ? 'Set' : 'Not set') },
          {
            header: 'Health',
            sortValue: (d) => d.health,
            cell: (d) => <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${HEALTH[d.health]?.[1]}`}>{HEALTH[d.health]?.[0]}</span>,
          },
          {
            header: 'Clock',
            cell: (d) =>
              d.clock_offset_seconds === null ? (
                <span className="text-gray-400">Not checked</span>
              ) : (
                <span className={d.clock_wrong ? 'font-semibold text-red-700' : ''} title={`Checked ${formatTime(d.clock_checked_at)}`}>{clockText(d.clock_offset_seconds)}</span>
              ),
          },
          { header: 'Status', sortValue: (d) => DEVICE_STATUS_LABEL[d.status] ?? d.status, cell: (d) => DEVICE_STATUS_LABEL[d.status] ?? d.status },
          { header: 'Last connected', sortValue: (d) => d.last_connected_at ?? '', cell: (d) => formatTime(d.last_connected_at) },
          { header: 'Active', sortValue: (d) => (d.is_active ? 'Yes' : 'No'), cell: (d) => (d.is_active ? 'Yes' : 'No') },
          { header: 'Actions', cell: (d) => <ActionButtons onEdit={() => openEdit(d)} editTitle={`Edit ${d.name}`} editLabel="Edit" /> },
        ]}
      />
    </div>
  );
}
