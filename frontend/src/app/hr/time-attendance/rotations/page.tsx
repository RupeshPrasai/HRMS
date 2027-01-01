'use client';

import { FormEvent, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { Rotation, ShiftOption } from '@/lib/shifts';
import ActionButtons from '@/components/ActionButtons';
import DataTable from '@/components/DataTable';
import Switch from '@/components/Switch';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const label = 'block text-sm font-medium text-gray-700 mb-1';
const field = 'px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm';
const STATUS_TABS = [
  ['all', 'All'],
  ['active', 'Active'],
  ['inactive', 'Inactive'],
] as const;
const inStatus = (r: Rotation, status: (typeof STATUS_TABS)[number][0]) => status === 'all' || r.is_active === (status === 'active');

export default function RotationsPage() {
  const scope = useAttendanceScope();
  const [rotations, setRotations] = useState<Rotation[]>([]);
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<{ editing: Rotation | null } | null>(null);
  const [name, setName] = useState('');
  const [days, setDays] = useState<string[]>([]);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [status, setStatus] = useState<(typeof STATUS_TABS)[number][0]>('all');
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();

  const load = () => {
    if (!scope.companyId) return setRotations([]);
    setError('');
    Promise.all([apiClient.getRotations(scope.companyId), apiClient.getShiftTemplates(scope.companyId)])
      .then(([patterns, templates]) => {
        setRotations(patterns.data);
        setShifts(templates.data);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load rotations')));
  };

  useEffect(() => {
    setPanel(null);
    // A shift belongs to one company.
    setShiftFilter('');
    setPicked(new Set());
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId]);

  const shiftName = (id: string) => (id ? (shifts.find((s) => s.id === id)?.name ?? 'Removed') : 'Off');

  // The search covers the rotation's name and the names of the shifts in it.
  const term = search.trim().toLowerCase();
  const shown = rotations.filter(
    (r) =>
      inStatus(r, status) &&
      (!shiftFilter || r.days.includes(shiftFilter)) &&
      (!term || [r.name, ...r.days.map(shiftName)].some((text) => text.toLowerCase().includes(term))),
  );
  const filtered = status !== 'all' || !!term || !!shiftFilter;
  const used = shifts.filter((s) => rotations.some((r) => r.days.includes(s.id)));

  // Bulk actions apply only to rotations that match, never to rows hidden by a filter.
  const chosen = shown.filter((r) => picked.has(r.id));
  const switchedOn = chosen.filter((r) => r.is_active);
  const switchedOff = chosen.filter((r) => !r.is_active);

  /** Asks first, changes one after another, then says which refused and why. */
  const changeStatus = (rows: Rotation[], on: boolean, bulk: boolean) => {
    const verb = on ? 'Activate' : 'Deactivate';
    const one = rows.length === 1;
    const run = async () => {
      setBusy(true);
      setError('');
      const failed: { id: string; message: string }[] = [];
      for (const r of rows) {
        try {
          await apiClient.setRotationActive(r.id, on);
        } catch (err) {
          failed.push({ id: r.id, message: `${r.name}: ${getErrorMessage(err, 'Could not change the rotation')}` });
        }
      }
      const res = await apiClient.getRotations(scope.companyId!).catch(() => null);
      if (res) setRotations(res.data);
      // After a bulk change only the ones that failed stay ticked; one switch leaves the ticks alone.
      if (bulk) setPicked(new Set(failed.map((f) => f.id)));
      setError(failed.map((f) => f.message).join(' '));
      setBusy(false);
    };
    confirm(
      {
        title: one ? `${verb} ${rows[0].name}?` : `${verb} ${rows.length} rotations?`,
        message: on
          ? `${one ? 'It' : 'They'} will be available to assign.`
          : `${one ? 'It' : 'They'} will no longer be available to assign. People already assigned keep following ${one ? 'it' : 'them'}.`,
        confirmText: verb,
        isDangerous: !on,
      },
      () => {
        void run();
      },
    );
  };

  const button = 'px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50';

  const open = (rotation: Rotation | null) => {
    setName(rotation?.name ?? '');
    setDays(rotation?.days ?? ['', '', '', '', '', '', '']);
    setActive(rotation?.is_active ?? true);
    setFormError('');
    setPanel({ editing: rotation });
  };

  const resize = (length: number) => {
    if (length < 2 || length > 42) return;
    setDays((list) => Array.from({ length }, (_, i) => list[i] ?? ''));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!scope.companyId) return;
    if (!name.trim()) return setFormError('Enter a rotation name.');
    if (!days.some(Boolean)) return setFormError('Choose a shift for at least one day.');
    const payload = { company_id: scope.companyId, name: name.trim(), days, is_active: active };
    setSaving(true);
    setFormError('');
    try {
      if (panel?.editing) await apiClient.updateRotation(panel.editing.id, payload);
      else await apiClient.createRotation(payload);
      setPanel(null);
      load();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save the rotation'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Rotations</h2>
          <p className="text-gray-600 mt-1">A repeating cycle of shifts and days off, for example morning, morning, night, off.</p>
        </div>
        <button
          onClick={() => open(null)}
          disabled={!scope.companyId}
          className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
        >
          + New rotation
        </button>
      </div>

      {((!scope.companyId && scope.hint) || scope.error || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{scope.error || error || scope.hint}</div>
      )}

      {panel && (
        <form onSubmit={save} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-gray-900">{panel.editing ? `Edit ${panel.editing.name}` : 'New rotation'}</h3>
            <button type="button" onClick={() => setPanel(null)} aria-label="Close" title="Close" className="w-8 h-8 shrink-0 rounded-md text-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800">
              ✕
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
            <div>
              <label className={label}>Name</label>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Front desk rotation" />
            </div>
            <div>
              <label className={label}>Days in the cycle</label>
              <input type="number" min={2} max={42} className={input} value={days.length} onChange={(e) => resize(Number(e.target.value))} />
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
            {days.map((value, i) => (
              <div key={i}>
                <label className={label}>Day {i + 1}</label>
                <select className={input} value={value} onChange={(e) => setDays((list) => list.map((d, n) => (n === i ? e.target.value : d)))}>
                  <option value="">Off</option>
                  {shifts
                    .filter((s) => s.is_active || s.id === value)
                    .map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
              </div>
            ))}
          </div>
          {panel.editing && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              Active (can be assigned)
            </label>
          )}
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <button type="button" onClick={() => setPanel(null)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save rotation'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-1 border-b border-gray-200">
        {STATUS_TABS.map(([key, title]) => (
          <button key={key} type="button" onClick={() => setStatus(key)} className={`px-4 py-3 text-sm font-semibold border-b-2 ${status === key ? 'border-indigo-700 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
            {title} <span className="font-normal">{rotations.filter((r) => inStatus(r, key)).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or shift" aria-label="Search rotations" className={`${field} w-72`} />
        <select value={shiftFilter} onChange={(e) => setShiftFilter(e.target.value)} aria-label="Uses shift" className={field}>
          <option value="">Uses shift: any</option>
          {used.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        {filtered && (
          <button type="button" className="text-sm font-semibold text-indigo-600 hover:underline" onClick={() => { setStatus('all'); setSearch(''); setShiftFilter(''); }}>
            Clear filters
          </button>
        )}
      </div>

      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-indigo-100">
          <p className="text-sm font-bold text-gray-900">
            {chosen.length} {chosen.length === 1 ? 'rotation' : 'rotations'} selected
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {switchedOff.length > 0 && (
              <button type="button" className={button} disabled={busy} onClick={() => changeStatus(switchedOff, true, true)}>
                Activate
              </button>
            )}
            {switchedOn.length > 0 && (
              <button type="button" className={button} disabled={busy} onClick={() => changeStatus(switchedOn, false, true)}>
                Deactivate
              </button>
            )}
            <button type="button" className={button} onClick={() => setPicked(new Set())}>
              Deselect
            </button>
          </div>
        </div>
      )}

      <DataTable
        selection={{ picked, onChange: setPicked, label: (r) => `Select ${r.name}` }}
        rows={shown}
        rowKey={(r) => r.id}
        empty={!scope.companyId ? 'Choose a company to see its rotations.' : rotations.length ? 'No rotations match the search or filters.' : 'No rotations yet. Create the shift templates first.'}
        columns={[
          { header: 'Rotation', sortValue: (r) => r.name, className: 'font-semibold text-gray-900', cell: (r) => r.name },
          { header: 'Cycle', sortValue: (r) => String(r.days.length), className: 'whitespace-nowrap', cell: (r) => `${r.days.length} days` },
          { header: 'Days', cell: (r) => r.days.map(shiftName).join(', ') },
          {
            header: 'Active',
            sortValue: (r) => (r.is_active ? 'Yes' : 'No'),
            cell: (r) => <Switch checked={r.is_active} disabled={busy} onChange={(on) => changeStatus([r], on, false)} label={`${r.name} is ${r.is_active ? 'active' : 'inactive'}`} />,
          },
          { header: 'Actions', cell: (r) => <ActionButtons onEdit={() => open(r)} editTitle={`Edit ${r.name}`} editLabel="Edit" /> },
        ]}
      />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
