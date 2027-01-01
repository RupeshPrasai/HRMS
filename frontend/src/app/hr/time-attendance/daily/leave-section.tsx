'use client';

import { FormEvent, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import DatePicker from '@/components/DatePicker';

export interface Leave {
  id: string;
  portion: 'FULL' | 'FIRST_HALF' | 'SECOND_HALF';
  leave_type: string | null;
  reason: string;
  created_by: string;
}

export const PORTION = { FULL: 'Full day', FIRST_HALF: 'First half', SECOND_HALF: 'Second half' } as const;
const TYPES = ['Sick', 'Casual', 'Annual', 'Unpaid', 'Other'];
const input = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm';

interface Props {
  companyId: string;
  employeeId: string;
  date: string;
  leave: Leave | null;
  /** What the punches alone would have said, while leave is marked. */
  usual: string | null;
  onChanged: () => void;
}

export default function LeaveSection({ companyId, employeeId, date, leave, usual, onChanged }: Props) {
  const [open, setOpen] = useState(false);
  const [portion, setPortion] = useState<Leave['portion']>('FULL');
  const [to, setTo] = useState(date);
  const [type, setType] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async (request: () => Promise<unknown>) => {
    setSaving(true);
    setError('');
    try {
      await request();
      setOpen(false);
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the leave'));
    }
    setSaving(false);
  };

  const mark = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError('Give a reason.');
    void save(() => apiClient.markLeave({ company_id: companyId, employee_id: employeeId, from: date, to: portion === 'FULL' ? to : date, portion, leave_type: type || null, reason }));
  };

  return (
    <div className="mb-4 space-y-2 border-b border-gray-200 pb-4">
      {leave && (
        <div className="rounded-md bg-purple-50 px-3 py-2 text-sm text-purple-900">
          <p className="font-semibold">
            {PORTION[leave.portion]} leave{leave.leave_type && ` · ${leave.leave_type}`}
          </p>
          <p className="text-xs">Marked by {leave.created_by}: {leave.reason}</p>
          {usual && <p className="text-xs">Without it: {usual}</p>}
          <button type="button" className="text-xs font-semibold underline" disabled={saving} onClick={() => save(() => apiClient.removeLeave(leave.id, companyId))}>
            Remove leave
          </button>
        </div>
      )}

      {open ? (
        <form onSubmit={mark} className="space-y-2">
          <select className={input} value={portion} onChange={(e) => setPortion(e.target.value as Leave['portion'])} aria-label="How much of the day">
            {Object.entries(PORTION).map(([key, title]) => (
              <option key={key} value={key}>{title}</option>
            ))}
          </select>
          {portion === 'FULL' && (
            <div className="text-xs font-medium text-gray-600">
              Until
              <DatePicker value={to} min={date} onChange={(iso) => setTo(iso || date)} className={input} />
            </div>
          )}
          <select className={input} value={type} onChange={(e) => setType(e.target.value)} aria-label="Leave type">
            <option value="">Leave type (optional)</option>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Reason" aria-label="Reason" />
          <div className="flex justify-end gap-2">
            <button type="button" className="px-3 py-1.5 rounded-md border border-gray-300 text-sm text-gray-700" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" disabled={saving} className="px-3 py-1.5 rounded-md bg-indigo-600 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Mark leave'}</button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="w-full px-3 py-2 rounded-md border border-purple-600 text-sm font-semibold text-purple-700 hover:bg-purple-50"
          onClick={() => { setPortion(leave?.portion ?? 'FULL'); setTo(date); setType(leave?.leave_type ?? ''); setReason(''); setError(''); setOpen(true); }}
        >
          {leave ? 'Change leave' : 'Mark leave'}
        </button>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
