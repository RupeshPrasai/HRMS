'use client';

import { FormEvent, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import DatePicker from '@/components/DatePicker';

export interface Punch {
  id: string;
  time: string;
  direction: string;
  device: string | null;
  source: string;
  role?: 'CHECK_IN' | 'BREAK_OUT' | 'BREAK_IN' | 'CHECK_OUT' | 'REPEAT' | 'EXTRA';
  added_by?: string | null;
  reason?: string | null;
  ignored?: { by: string | null; reason: string | null } | null;
  set_role?: string | null;
  history?: { action: string; detail: string | null; reason: string | null; changed_by: string; created_at: string }[];
}

const DIRECTION: Record<string, string> = { IN: 'Check-in', OUT: 'Check-out', UNKNOWN: 'Not pressed' };
const ROLE = { CHECK_IN: 'Check-in', BREAK_OUT: 'Break out', BREAK_IN: 'Break in', CHECK_OUT: 'Check-out', REPEAT: 'Repeat, ignored', EXTRA: 'Not used' };
const TYPES = [
  ['CHECK_IN', 'Check-in'],
  ['BREAK_OUT', 'Break out'],
  ['BREAK_IN', 'Break in'],
  ['CHECK_OUT', 'Check-out'],
] as const;
const typeName = (role: string | null) => TYPES.find(([key]) => key === role)?.[1] ?? 'automatic';
const ACTION: Record<string, string> = { ADDED: 'Added', IGNORED: 'Ignored', RESTORED: 'Restored', TYPE_CHANGED: 'Type set to' };
const input = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm';
const link = 'text-xs font-semibold text-indigo-600 hover:underline';

interface Props {
  companyId: string;
  /** Empty for a device PIN that matches nobody: there is no one to add a punch for. */
  employeeId: string | null;
  date: string;
  punches: Punch[];
  /** The shift of the row that is open, so a correction stays with it. */
  slot: number | null;
  hasBreaks: boolean;
  missing: string[];
  onChanged: () => void;
}

/** One person's punches, with the means to put them right. */
export default function PunchPanel({ companyId, employeeId, date, punches, slot, hasBreaks, missing, onChanged }: Props) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: string; action: 'IGNORE' | 'SET_TYPE' } | null>(null);
  const [role, setRole] = useState('');
  const [day, setDay] = useState(date);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setAdding(false);
    setEditing(null);
    setRole('');
    setTime('');
    setReason('');
    setError('');
  };

  const save = async (request: () => Promise<unknown>) => {
    setSaving(true);
    setError('');
    try {
      await request();
      reset();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the correction'));
    }
    setSaving(false);
  };

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!time || !reason.trim()) return setError('Enter the time and a reason.');
    void save(() => apiClient.addPunch({ company_id: companyId, employee_id: employeeId, date: day, time, reason, role: role || null, for_date: date, for_slot: slot }));
  };

  const change = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError('Give a reason.');
    const { id, action } = editing!;
    void save(() => apiClient.changePunch(id, { company_id: companyId, action, reason, role: role || null, for_date: date, for_slot: slot }));
  };

  // Breaks are only offered on a shift that has them.
  const typeField = (
    <select className={input} value={role} onChange={(e) => setRole(e.target.value)} aria-label="Punch type">
      <option value="">Work it out from the time</option>
      {TYPES.filter(([key]) => hasBreaks || !key.startsWith('BREAK')).map(([key, title]) => (
        <option key={key} value={key}>{title}</option>
      ))}
    </select>
  );

  const reasonField = <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Reason" aria-label="Reason" />;
  const buttons = (title: string) => (
    <div className="flex justify-end gap-2">
      <button type="button" className="px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700" onClick={reset}>Cancel</button>
      <button type="submit" disabled={saving} className="px-3 py-1.5 rounded-md bg-indigo-600 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : title}</button>
    </div>
  );

  return (
    <div className="space-y-3">
      {!punches.length && <p className="text-sm text-gray-500">No punches.</p>}
      <ul className="divide-y divide-gray-100">
        {punches.map((p) => (
          <li key={p.id} className="py-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className={`font-mono ${p.ignored ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{p.time}</span>
              <span className="text-right">
                <span className="block text-gray-800">{p.ignored ? 'Ignored' : p.role ? ROLE[p.role] : (DIRECTION[p.direction] ?? p.direction)}</span>
                <span className="block text-xs text-gray-500">{p.source === 'MANUAL' ? `Added by ${p.added_by ?? 'hand'}` : (p.device ?? 'Removed device')}</span>
              </span>
            </div>
            {p.history?.map((h, i) => (
              <p key={i} className="text-xs text-gray-500">
                {ACTION[h.action]}{h.action === 'TYPE_CHANGED' ? ` ${typeName(h.detail)}` : ''} by {h.changed_by}{h.reason && `: ${h.reason}`}
              </p>
            ))}
            {p.ignored ? (
              <button type="button" className={link} disabled={saving} onClick={() => save(() => apiClient.changePunch(p.id, { company_id: companyId, action: 'RESTORE' }))}>Restore</button>
            ) : editing?.id === p.id ? (
              <form onSubmit={change} className="mt-2 space-y-2">
                {editing.action === 'SET_TYPE' && typeField}
                {reasonField}
                {buttons(editing.action === 'SET_TYPE' ? 'Change type' : 'Ignore punch')}
              </form>
            ) : (
              <div className="flex gap-3">
                {employeeId && (
                  <button type="button" className={link} onClick={() => { reset(); setRole(p.set_role ?? ''); setEditing({ id: p.id, action: 'SET_TYPE' }); }}>Change type</button>
                )}
                <button type="button" className={link} onClick={() => { reset(); setEditing({ id: p.id, action: 'IGNORE' }); }}>Ignore</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      {employeeId &&
        (adding ? (
          <form onSubmit={add} className="space-y-2 border-t border-gray-200 pt-3">
            <p className="text-sm font-semibold text-gray-900">Add a punch</p>
            <DatePicker value={day} onChange={(iso) => setDay(iso || date)} className={input} />
            <input type="time" className={input} value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" />
            {typeField}
            {reasonField}
            {buttons('Add punch')}
          </form>
        ) : (
          <button type="button" className="w-full px-3 py-2 rounded-md border border-indigo-600 text-sm font-semibold text-indigo-700 hover:bg-indigo-50" onClick={() => { reset(); setDay(date); setRole(TYPES.find(([key]) => missing.includes(key))?.[0] ?? ''); setAdding(true); }}>
            + Add a punch
          </button>
        ))}
    </div>
  );
}
