'use client';

import { FormEvent, useState } from 'react';
import { ELIGIBLE, EventRules, TimeOffPolicy } from '@/lib/timeOff';

const field = 'w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';

/** Creates or edits a policy that gives a fixed number of days per event. */
export default function EventPolicyDialog({ policy, onClose, onSave }: { policy?: TimeOffPolicy; onClose: () => void; onSave: (name: string, event: EventRules) => void }) {
  const [name, setName] = useState(policy?.name ?? '');
  const [event, setEvent] = useState<EventRules>(policy?.event ?? { days: '', paidDays: '', eligible: 'all' });
  const set = (changes: Partial<EventRules>) => setEvent((e) => ({ ...e, ...changes }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSave(name.trim(), event);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label="Per Event Policy" className="w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-2xl">
        <h3 className="header-text text-xl font-bold">{policy ? 'Edit Policy' : 'New Per Event Policy'}</h3>
        <label className="block text-sm text-gray-900">
          <span className="mb-1 block">Policy Name*</span>
          <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maternity Leave" className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-gray-900">
            <span className="mb-1 block">Days per event*</span>
            <input type="number" min={1} required value={event.days} onChange={(e) => set({ days: e.target.value })} className={field} />
          </label>
          <label className="block text-sm text-gray-900">
            <span className="mb-1 block">Paid days*</span>
            <input type="number" min={0} max={event.days || undefined} required value={event.paidDays} onChange={(e) => set({ paidDays: e.target.value })} className={field} />
          </label>
        </div>
        <label className="block text-sm text-gray-900">
          <span className="mb-1 block">Who can take it?</span>
          <select value={event.eligible} onChange={(e) => set({ eligible: e.target.value as EventRules['eligible'] })} className={field}>
            {Object.entries(ELIGIBLE).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center justify-end gap-4">
          <button type="button" onClick={onClose} className="header-text text-sm font-medium hover:underline">
            Cancel
          </button>
          <button type="submit" className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
