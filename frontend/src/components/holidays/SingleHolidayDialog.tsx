'use client';

import { FormEvent, useState } from 'react';
import DatePicker from '@/components/DatePicker';
import { apiClient, getErrorMessage } from '@/lib/api';
import type { Holiday } from '@/lib/holidays';
import { AssignTo, ErrorText, Modal, People, field, primary, secondary, toAssignment, toTargets } from './shared';

interface Props {
  companyId: string;
  /** The holiday being edited; absent for a new one. */
  holiday?: Holiday;
  options: People;
  onClose: () => void;
  onSaved: (message: string, date: string) => void;
}

export default function SingleHolidayDialog({ companyId, holiday, options, onClose, onSaved }: Props) {
  // A repeating holiday is edited at the date it was first entered, so earlier years keep it.
  const first = holiday?.repeats_yearly ? holiday.first_date : holiday?.start_date;
  const [name, setName] = useState(holiday?.name ?? '');
  const [from, setFrom] = useState(first ?? '');
  const [to, setTo] = useState(holiday && holiday.end_date !== holiday.start_date ? holiday.end_date : '');
  const [range, setRange] = useState(!!to);
  const [repeats, setRepeats] = useState(holiday?.repeats_yearly ?? false);
  const [assignment, setAssignment] = useState(() => toAssignment(holiday?.targets));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const end = range ? to : from;
  const days = range && from && to ? Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1 : 1;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const targets = toTargets(assignment);
    if (!name.trim()) return setError('Enter a holiday name.');
    if (!from || !end) return setError('Choose the date.');
    if (end < from) return setError('The last day is before the first.');
    if (!targets) return setError('Choose who the holiday applies to.');
    const data = { name: name.trim(), start_date: from, end_date: end, repeats_yearly: !range && repeats, targets };
    setSaving(true);
    setError('');
    try {
      if (holiday) {
        await apiClient.updateHoliday(holiday.id, data);
        onSaved('Holiday saved', from);
      } else {
        const res = await apiClient.addHolidays(companyId, [{ ...data, source: 'custom' }]);
        onSaved(res.data.added ? 'Holiday added' : 'That holiday is already in the list', from);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the holiday'));
      setSaving(false);
    }
  };

  return (
    <Modal title={holiday ? 'Edit holiday' : 'Add holiday · single'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold text-gray-700">
          Holiday name
          <input autoFocus value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className={`${field} mt-1 font-normal`} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="text-sm font-semibold text-gray-700">
            <span className="mb-1 block">{range ? 'From date' : 'Date'}</span>
            <DatePicker value={from} onChange={setFrom} className={`${field} font-normal`} />
          </div>
          {range && (
            <div className="text-sm font-semibold text-gray-700">
              <span className="mb-1 block">To date</span>
              <DatePicker value={to} min={from} onChange={setTo} className={`${field} font-normal`} />
              {days > 0 && to && <p className="mt-1 text-xs font-normal text-gray-500">{days} days, both included</p>}
            </div>
          )}
        </div>
        <button type="button" onClick={() => setRange(!range)} className="text-sm header-text hover:underline">
          {range ? 'Only one day? Use a single date' : 'More than one day?'}
        </button>
        <AssignTo value={assignment} onChange={setAssignment} options={options} />
        {!range && (
          <label className="flex items-center gap-2 text-sm text-gray-800">
            <input type="checkbox" checked={repeats} onChange={(e) => setRepeats(e.target.checked)} />
            Repeats every year on the same date
          </label>
        )}
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={secondary}>Cancel</button>
          <button type="submit" disabled={saving} className={primary}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
