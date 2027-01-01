'use client';

import { useState } from 'react';
import { StaffMember } from './holiday';

export interface StaffFilter {
  title: string;
  options: { value: string; label: string; matches: (e: StaffMember) => boolean }[];
}

interface Props {
  title: string;
  staff: StaffMember[];
  /** Narrow the available list by department, location and so on. */
  filters: StaffFilter[];
  value: string[];
  onSave: (ids: string[]) => void;
  onClose: () => void;
}

const fullName = (e: StaffMember) => `${e.first_name} ${e.last_name}`;

/** Two lists with move buttons, for choosing employees. Nothing changes until Save. */
export default function EmployeeTransfer({ title, staff, filters, value, onSave, onClose }: Props) {
  const [chosen, setChosen] = useState<string[]>(value);
  const [marked, setMarked] = useState<string[]>([]);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');

  const sorted = [...staff].sort((a, b) => fullName(a).localeCompare(fullName(b)));
  const active = filters.flatMap((f) => f.options.map((o) => ({ ...o, key: `${f.title}|${o.value}` }))).find((o) => o.key === filter);
  const available = sorted.filter(
    (e) =>
      !chosen.includes(e.id) &&
      (!active || active.matches(e)) &&
      fullName(e).toLowerCase().includes(search.trim().toLowerCase())
  );
  const selected = sorted.filter((e) => chosen.includes(e.id));

  const markedAvailable = available.filter((e) => marked.includes(e.id)).map((e) => e.id);
  const markedSelected = selected.filter((e) => marked.includes(e.id)).map((e) => e.id);

  const add = (ids: string[]) => {
    setChosen((c) => [...c, ...ids.filter((id) => !c.includes(id))]);
    setMarked([]);
  };
  const remove = (ids: string[]) => {
    setChosen((c) => c.filter((id) => !ids.includes(id)));
    setMarked([]);
  };

  const row = (e: StaffMember, move: (ids: string[]) => void) => (
    <li key={e.id}>
      <button
        type="button"
        aria-pressed={marked.includes(e.id)}
        onClick={() => setMarked((m) => (m.includes(e.id) ? m.filter((id) => id !== e.id) : [...m, e.id]))}
        onDoubleClick={() => move([e.id])}
        className={`w-full text-left px-4 py-2.5 text-sm text-gray-900 border-b border-gray-200 ${marked.includes(e.id) ? 'bg-green-100' : 'bg-white hover:bg-gray-50'}`}
      >
        {fullName(e)}
      </button>
    </li>
  );

  const moveButton = (label: string, name: string, onClick: () => void, disabled: boolean) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={name}
      title={name}
      className="w-9 h-7 rounded-full border border-gray-400 bg-white text-gray-800 hover:bg-gray-100 disabled:opacity-40"
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div role="dialog" aria-label={title} className="w-full max-w-2xl bg-white rounded-xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 bg-gray-50 rounded-t-xl border-b border-gray-200">
          <h3 className="text-lg font-bold text-[#0b5d2e]">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-7 rounded-full border border-gray-400 text-gray-700 hover:bg-gray-100">
            ×
          </button>
        </div>

        <div className="flex items-stretch gap-4 p-5">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-800 mb-2">Available Employees</p>
            <div className="h-72 flex flex-col border border-gray-300 rounded-lg overflow-hidden">
              <div className="p-3 space-y-2 bg-gray-50 border-b border-gray-200">
                <select className="w-full px-3 py-1.5 border border-gray-400 rounded-md text-sm bg-white" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter employees">
                  <option value="">-Select-</option>
                  {filters.map((f) => (
                    <optgroup key={f.title} label={f.title}>
                      {f.options.map((o) => (
                        <option key={o.value} value={`${f.title}|${o.value}`}>{o.label}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <input className="w-full px-3 py-1.5 border border-gray-400 rounded-md text-sm bg-white" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <ul className="flex-1 overflow-y-auto">
                {available.map((e) => row(e, add))}
                {available.length === 0 && <li className="px-4 py-3 text-sm text-gray-500">No employees found</li>}
              </ul>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-2 pt-6">
            {moveButton('»', 'Add all listed', () => add(available.map((e) => e.id)), available.length === 0)}
            {moveButton('›', 'Add selected', () => add(markedAvailable), markedAvailable.length === 0)}
            {moveButton('‹', 'Remove selected', () => remove(markedSelected), markedSelected.length === 0)}
            {moveButton('«', 'Remove all', () => remove(chosen), chosen.length === 0)}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-800 mb-2">Selected Employees</p>
            <div className="h-72 border border-gray-300 rounded-lg bg-gray-50 overflow-hidden">
              {selected.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-8">
                  <svg viewBox="0 0 24 24" className="w-14 h-14 text-gray-500 mb-4" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="10" r="3.5" />
                    <path d="M5.5 19c1.2-2.8 3.6-4 6.5-4s5.3 1.2 6.5 4" />
                  </svg>
                  <p className="text-sm text-gray-600">You haven&apos;t added any employees yet.</p>
                </div>
              ) : (
                <ul className="h-full overflow-y-auto">{selected.map((e) => row(e, remove))}</ul>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end items-center gap-5 px-5 py-3 bg-gray-50 rounded-b-xl border-t border-gray-200">
          <button type="button" onClick={onClose} className="text-sm text-[#1e40af] hover:underline">
            Cancel
          </button>
          <button type="button" onClick={() => onSave(chosen)} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0b5d2e] hover:bg-[#094a25]">
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
