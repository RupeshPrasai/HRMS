'use client';

import { FormEvent, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { addDays, ShiftOption, todayText, WEEKDAYS } from '@/lib/shifts';
import DatePicker from '@/components/DatePicker';
import SearchableSelect from '@/components/SearchableSelect';

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm';
const label = 'block text-sm font-medium text-gray-700 mb-1';
const choice = (on: boolean) =>
  `px-4 py-2 rounded-lg border text-sm font-semibold ${on ? 'border-indigo-600 bg-indigo-100 text-indigo-800' : 'border-gray-300 bg-white text-gray-900 hover:bg-gray-50'}`;

interface Props {
  companyId: string;
  people: { id: string; name: string }[];
  onClose: () => void;
  /** Runs after any change, even one that only worked for some people. */
  onSaved: () => void;
}

/** Gives the chosen people their own shift from a date onwards. */
export default function ChangeShiftDialog({ companyId, people, onClose, onSaved }: Props) {
  const tomorrow = addDays(todayText(), 1);
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [shift, setShift] = useState('');
  const [from, setFrom] = useState(tomorrow); // today's shift is already set
  const [weekdays, setWeekdays] = useState([0, 1, 2, 3, 4, 5]);
  const [holidays, setHolidays] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .getShiftTemplates(companyId)
      .then((res) => setShifts((res.data as ShiftOption[]).filter((s) => s.is_active)))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load shifts')));
  }, [companyId]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!shift) return setError('Choose a shift.');
    if (!weekdays.length) return setError('Choose the working days.');
    setSaving(true);
    setError('');
    // Each person gets their own assignment, which overrides the company or department one.
    const failed: string[] = [];
    for (const person of people) {
      try {
        await apiClient.createShiftAssignment({
          company_id: companyId,
          target_type: 'EMPLOYEE',
          target_id: person.id,
          template_id: shift,
          rotation_id: null,
          weekdays,
          anchor_day: 1,
          works_on_holidays: holidays,
          start_date: from,
          end_date: null,
        });
      } catch (err) {
        failed.push(`${person.name}: ${getErrorMessage(err, 'Could not change the shift')}`);
      }
    }
    onSaved();
    if (!failed.length) return onClose();
    setError(failed.join(' '));
    setSaving(false);
  };

  const options = shifts.map((s) => ({ value: s.id, label: `${s.name} (${s.start_time}–${s.end_time})` }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <form onSubmit={save} role="dialog" aria-modal="true" aria-label="Change from a date onwards" className="w-full max-w-lg rounded-xl bg-white p-6 space-y-4 shadow-xl">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Change from a date onwards</h3>
          <p className="text-sm text-gray-600">{people.length === 1 ? people[0].name : `${people.length} people`}</p>
        </div>

        <div>
          <span className={label}>Shift</span>
          <SearchableSelect ariaLabel="Shift" className={input} value={shift} onChange={setShift} options={options} />
        </div>

        <div>
          <span className={label}>From</span>
          <DatePicker value={from} min={tomorrow} onChange={(iso) => iso && setFrom(iso)} className={input} />
        </div>

        <div>
          <span className={label}>Working days</span>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((name, i) => {
              const on = weekdays.includes(i);
              return (
                <button key={name} type="button" aria-pressed={on} className={`${choice(on)} !px-3`} onClick={() => setWeekdays(on ? weekdays.filter((d) => d !== i) : [...weekdays, i])}>
                  {name}
                </button>
              );
            })}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-900">
          <input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={holidays} onChange={(e) => setHolidays(e.target.checked)} />
          Works on holidays
        </label>

        <p className="text-xs text-gray-500">Each person gets their own assignment from this date. Days already changed by hand stay as they are.</p>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save change'}
          </button>
        </div>
      </form>
    </div>
  );
}
