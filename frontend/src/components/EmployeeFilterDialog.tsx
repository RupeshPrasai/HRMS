'use client';

import { useState } from 'react';
import { EmployeeRow, FILTERS } from '@/components/AddEmployeesModal';
import { EmployeeFilter } from '@/lib/timeOff';

/** An employee matches when, for every filtered category, they have one of its ticked values. */
export const matchingEmployees = (employees: EmployeeRow[], filters: EmployeeFilter[]) =>
  employees.filter((e) => filters.every((f) => f.values.includes(FILTERS.find((x) => x.label === f.category)?.get(e) ?? '')));

interface Props {
  employees: EmployeeRow[];
  /** Empty for all employees. */
  filters: EmployeeFilter[];
  onClose: () => void;
  onSave: (filters: EmployeeFilter[]) => void;
}

export default function EmployeeFilterDialog({ employees, filters, onClose, onSave }: Props) {
  const [some, setSome] = useState(filters.length > 0);
  const [chosen, setChosen] = useState(filters);
  const [expanded, setExpanded] = useState('');

  const valuesOf = (category: string) => chosen.find((f) => f.category === category)?.values ?? [];
  const toggle = (category: string, value: string) => {
    const old = valuesOf(category);
    const values = old.includes(value) ? old.filter((v) => v !== value) : [...old, value];
    const others = chosen.filter((f) => f.category !== category);
    setChosen(values.length ? [...others, { category, values }] : others);
  };
  const matches = matchingEmployees(employees, chosen).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label="Filter Options" className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-gray-50 px-5 py-3">
          <h3 className="text-xl font-bold header-text">Filter Options</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-full border border-gray-400 bg-white px-3 py-0.5 text-sm text-gray-800 hover:bg-gray-100">
            ✕
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-5 py-5">
          <label className="block text-sm text-gray-900">
            <span className="mb-1 block">Include</span>
            <select autoFocus value={some ? 'some' : 'all'} onChange={(e) => setSome(e.target.value === 'some')} className="w-48 rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600">
              <option value="all">All Employees</option>
              <option value="some">Only Some Employees</option>
            </select>
          </label>

          {some && (
            <>
              <div className="flex items-center justify-between text-sm text-gray-900">
                <span>Filter Employees By</span>
                <span>
                  <span aria-hidden>👤</span> {matches} {matches === 1 ? 'Match' : 'Matches'}
                </span>
              </div>
              <div className="max-h-44 overflow-y-auto rounded-lg border border-gray-300">
                {FILTERS.map((f) => {
                  // Ticked values stay listed even when no employee has them any more.
                  const values = Array.from(new Set([...employees.map(f.get).filter((v): v is string => !!v), ...valuesOf(f.label)])).sort();
                  const picked = valuesOf(f.label);
                  const open = expanded === f.label;
                  const label = f.label === 'Employment Status' ? 'Employee Status' : f.label;
                  return (
                    <div key={f.label}>
                      <button type="button" aria-expanded={open} onClick={() => setExpanded(open ? '' : f.label)} className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-gray-900 hover:bg-gray-50 ${open ? 'bg-gray-50' : ''}`}>
                        <span aria-hidden className="w-3 text-xs">
                          {open ? '▼' : '▶'}
                        </span>
                        {label} ({picked.length || values.length})
                      </button>
                      {open && (
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 px-8 py-2">
                          {values.length === 0 && <span className="text-sm text-gray-500">Nothing to choose</span>}
                          {values.map((value) => (
                            <label key={value} className={`flex items-center gap-2 text-sm text-gray-900 ${picked.includes(value) ? 'font-semibold' : ''}`}>
                              <input type="checkbox" checked={picked.includes(value)} onChange={() => toggle(f.label, value)} className="h-4 w-4 shrink-0 accent-indigo-600" />
                              {value}
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-4 bg-gray-50 px-5 py-3">
          <button type="button" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">
            Cancel
          </button>
          <button type="button" disabled={some && !chosen.length} onClick={() => onSave(some ? chosen : [])} className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-500">
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
