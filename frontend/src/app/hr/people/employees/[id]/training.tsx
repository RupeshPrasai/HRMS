'use client';

import { useEffect, useState } from 'react';
import ActionButtons from '@/components/ActionButtons';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import DatePicker from '@/components/DatePicker';
import { getErrorMessage } from '@/lib/api';
import { Tracked, loadTracked } from '@/lib/training';

type Entry = Record<string, string>;

/** Entry value -> the Add Employee form field that holds one completed training. */
export const FORM_FIELDS: Record<string, string> = {
  title: 'completed_title',
  category: 'completed_category',
  cost: 'completed_cost',
  credits: 'completed_credits',
  hours: 'completed_hours',
  instructor: 'completed_instructor',
  notes: 'completed_notes',
};

/** Saved entries, followed by one typed on the employee form and not yet taken into the list. */
export function readTrainings(details: Record<string, any>): Entry[] {
  const list: Entry[] = Array.isArray(details.training_list) ? details.training_list : [];
  const typed: Entry = Object.fromEntries(Object.entries(FORM_FIELDS).flatMap(([key, field]) => (details[field] ? [[key, String(details[field])]] : [])));
  return Object.keys(typed).length ? [...list, typed] : list;
}

export function trainingDetails(details: Record<string, any>, list: Entry[]) {
  const next: Record<string, any> = { ...details, training_list: list };
  Object.values(FORM_FIELDS).forEach((field) => delete next[field]);
  return next;
}

// Placeholders only: there is no training assignment feature yet. They are marked as dummy on screen.
const UPCOMING = [
  { group: '', items: [['Harassment Training', 'Due Jul 26, 2027']] },
  { group: 'Product Training', items: [['HR System Demo Video', 'No due date'], ['Getting Started with the HR System', 'Due Jan 23, 2027']] },
  { group: 'Health and Safety', items: [['Working from Home Safely', 'Due Feb 19, 2027']] },
];
const DUMMY_COMPLETED: Entry[] = [
  { title: 'Harassment Training', date: '2026-07-26' },
  { title: 'New Hire Training', date: '2026-07-30' },
  { title: 'Company Handbook Quiz', date: '2026-07-30' },
  { title: 'CPR', date: '2026-11-20', cost: '50' },
];

const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const input = 'w-full min-h-[46px] px-4 py-2 border border-gray-400 rounded-xl shadow-sm text-sm text-gray-800 bg-white focus:ring-2 focus:ring-indigo-500 outline-none';
const select = 'min-h-[42px] px-3 border border-gray-400 rounded-xl text-sm bg-white';
const card = 'relative overflow-hidden bg-white rounded-2xl shadow-sm border border-gray-100 p-6';
const row = 'flex items-center gap-3 px-3 py-3 border-b border-gray-200 text-sm';

function Watermark() {
  return (
    <span className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
      <span className="-rotate-12 text-7xl font-black tracking-widest text-gray-500/15">DUMMY</span>
      <span className="sr-only">Sample data, not real records</span>
    </span>
  );
}

interface Props {
  entries: Entry[];
  canEdit: boolean;
  onSave: (entries: Entry[]) => Promise<void>;
}

export default function Training({ entries, canEdit, onSave }: Props) {
  const [order, setOrder] = useState<'recent' | 'oldest' | 'title'>('recent');
  const [year, setYear] = useState('');
  const [editing, setEditing] = useState<{ index: number; entry: Entry } | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Which details Training Settings says to track.
  const [tracked, setTracked] = useState<Tracked>();
  useEffect(() => setTracked(loadTracked()), []);

  const dummy = !entries.length;
  const all = dummy ? DUMMY_COMPLETED : entries;
  const years = Array.from(new Set(all.map((x) => x.date?.slice(0, 4)).filter(Boolean))).sort().reverse();
  // A year that no longer has entries falls back to all years.
  const chosenYear = years.includes(year) ? year : '';
  const shown = all
    .map((entry, i) => ({ entry, i }))
    .filter(({ entry }) => !chosenYear || entry.date?.startsWith(chosenYear))
    .sort((a, b) =>
      order === 'title'
        ? (a.entry.title || '').localeCompare(b.entry.title || '')
        : (order === 'recent' ? -1 : 1) * (a.entry.date || '').localeCompare(b.entry.date || '')
    );
  const cost = shown.reduce((sum, x) => sum + (Number(x.entry.cost) || 0), 0);

  const open = (index: number, entry: Entry) => {
    setError('');
    setEditing({ index, entry });
  };
  const store = async (next: Entry[]) => {
    setSaving(true);
    setError('');
    try {
      await onSave(next);
      setEditing(null);
    } catch (e) {
      setError(getErrorMessage(e, 'Could not save the training'));
    } finally {
      setSaving(false);
    }
  };
  const commit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    if (!editing.entry.title?.trim()) return setError('Title is required');
    if (!editing.entry.date) return setError('Completed date is required');
    const next = [...entries];
    next[editing.index] = editing.entry;
    store(next);
  };
  const set = (key: string, value: string) => setEditing((old) => old && { ...old, entry: { ...old.entry, [key]: value } });
  const field = (key: string, label: string, type = 'text') => (
    <label className="block">
      <span className="block text-sm text-gray-900 mb-1">{label}</span>
      <input type={type} min={type === 'number' ? 0 : undefined} step="any" value={editing?.entry[key] || ''} onChange={(e) => set(key, e.target.value)} className={input} />
    </label>
  );

  return (
    <>
      <section className={card}>
        <h3 className="text-xl font-bold text-indigo-800 mb-3">Upcoming Training</h3>
        {UPCOMING.map(({ group, items }) => (
          <div key={group}>
            {group && <h4 className="mt-4 text-lg font-bold text-indigo-800">{group}</h4>}
            {items.map(([title, due]) => (
              <div key={title} className={row}>
                <input type="checkbox" disabled className="w-5 h-5" aria-label={title} />
                <span className="text-indigo-700">{title}</span>
                <span className="text-xs text-gray-500">{due}</span>
              </div>
            ))}
          </div>
        ))}
        <Watermark />
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h3 className="text-xl font-bold text-indigo-800">Completed Training</h3>
          <div className="relative z-10 flex flex-wrap items-center gap-3">
            {canEdit && (
              <button type="button" onClick={() => open(entries.length, {})} className="text-sm font-semibold text-indigo-700 hover:underline">
                ⊕ Record a Training
              </button>
            )}
            <select value={order} onChange={(e) => setOrder(e.target.value as typeof order)} aria-label="Sort" className={select}>
              <option value="recent">Most Recent</option>
              <option value="oldest">Oldest</option>
              <option value="title">Title</option>
            </select>
            <select value={chosenYear} onChange={(e) => setYear(e.target.value)} aria-label="Year" className={select}>
              <option value="">All years</option>
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>
        {shown.map(({ entry, i }) => (
          <div key={i} className={row}>
            <input type="checkbox" checked disabled className="w-5 h-5" aria-label="Completed" />
            {canEdit && !dummy ? (
              <button type="button" onClick={() => open(i, entry)} className="text-left text-indigo-700 hover:underline">
                {entry.title || 'Untitled'}
              </button>
            ) : (
              <span className="text-indigo-700">{entry.title || 'Untitled'}</span>
            )}
            <span className="text-xs text-gray-500">{entry.date ? `Completed ${day(entry.date)}` : 'No completion date'}</span>
            {canEdit && !dummy && (
              <span className="ml-auto">
                <ActionButtons onEdit={() => open(i, entry)} onDelete={() => setRemoving(i)} />
              </span>
            )}
          </div>
        ))}
        <p className="px-3 pt-4 text-sm text-gray-800">
          {shown.length} {shown.length === 1 ? 'Training' : 'Trainings'} Completed{tracked?.cost && ` · Cost: NPR ${cost.toLocaleString('en-US')}`}
        </p>
        {!editing && error && <p className="px-3 pt-2 text-sm text-red-700">{error}</p>}
        {dummy && <Watermark />}
      </section>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={commit} role="dialog" aria-modal="true" aria-label="Training" className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
            <h4 className="px-6 py-4 bg-gray-100 text-xl font-bold text-indigo-800">{editing.index < entries.length ? 'Edit Training' : 'Record a Training'}</h4>
            <div className="flex-1 overflow-y-auto px-6 py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {field('title', 'Title*')}
              <div>
                <span className="block text-sm text-gray-900 mb-1">Completed Date*</span>
                <DatePicker value={editing.entry.date || ''} onChange={(v) => set('date', v)} className={input} />
              </div>
              {field('category', 'Category')}
              {tracked?.cost && field('cost', 'Cost (NPR)', 'number')}
              {tracked?.credits && field('credits', 'Credits', 'number')}
              {tracked?.hours && field('hours', 'Hours', 'number')}
              {tracked?.instructor && field('instructor', 'Instructor')}
              <label className="block sm:col-span-2">
                <span className="block text-sm text-gray-900 mb-1">Notes</span>
                <textarea rows={3} value={editing.entry.notes || ''} onChange={(e) => set('notes', e.target.value)} className={input} />
              </label>
            </div>
            <div className="flex items-center justify-end gap-5 px-6 py-4 bg-gray-100">
              {error && <p className="mr-auto text-sm text-red-700">{error}</p>}
              <button type="button" onClick={() => setEditing(null)} className="text-sm font-semibold text-indigo-700 hover:underline">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        isOpen={removing !== null}
        options={{
          title: 'Delete training?',
          message: `${(removing !== null && entries[removing]?.title) || 'This training'} will be removed. This cannot be undone.`,
          confirmText: 'Delete',
          isDangerous: true,
        }}
        onConfirm={() => {
          const i = removing;
          setRemoving(null);
          store(entries.filter((_, x) => x !== i));
        }}
        onCancel={() => setRemoving(null)}
      />
    </>
  );
}
