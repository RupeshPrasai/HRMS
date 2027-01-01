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
}

const DIRECTION: Record<string, string> = { IN: 'Check-in', OUT: 'Check-out', UNKNOWN: 'Not pressed' };
const ROLE = { CHECK_IN: 'Check-in', BREAK_OUT: 'Break out', BREAK_IN: 'Break in', CHECK_OUT: 'Check-out', REPEAT: 'Repeat, ignored', EXTRA: 'Not used' };
const input = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm';
const link = 'text-xs font-semibold text-indigo-600 hover:underline';

interface Props {
  companyId: string;
  /** Empty for a device PIN that matches nobody: there is no one to add a punch for. */
  employeeId: string | null;
  date: string;
  punches: Punch[];
  onChanged: () => void;
}

/** One person's punches, with the means to put them right. */
export default function PunchPanel({ companyId, employeeId, date, punches, onChanged }: Props) {
  const [adding, setAdding] = useState(false);
  const [ignoring, setIgnoring] = useState<string | null>(null);
  const [day, setDay] = useState(date);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setAdding(false);
    setIgnoring(null);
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
    void save(() => apiClient.addPunch({ company_id: companyId, employee_id: employeeId, date: day, time, reason }));
  };

  const ignore = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError('Give a reason.');
    void save(() => apiClient.setPunchIgnored(ignoring!, { company_id: companyId, ignored: true, reason }));
  };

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
            {p.reason && <p className="text-xs text-gray-500">Added: {p.reason}</p>}
            {p.ignored && <p className="text-xs text-gray-500">Ignored by {p.ignored.by}: {p.ignored.reason}</p>}
            {p.ignored ? (
              <button type="button" className={link} disabled={saving} onClick={() => save(() => apiClient.setPunchIgnored(p.id, { company_id: companyId, ignored: false }))}>Restore</button>
            ) : ignoring === p.id ? (
              <form onSubmit={ignore} className="mt-2 space-y-2">
                {reasonField}
                {buttons('Ignore punch')}
              </form>
            ) : (
              <button type="button" className={link} onClick={() => { reset(); setIgnoring(p.id); }}>Ignore</button>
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
            {reasonField}
            {buttons('Add punch')}
          </form>
        ) : (
          <button type="button" className="w-full px-3 py-2 rounded-md border border-indigo-600 text-sm font-semibold text-indigo-700 hover:bg-indigo-50" onClick={() => { reset(); setDay(date); setAdding(true); }}>
            + Add a punch
          </button>
        ))}
    </div>
  );
}
