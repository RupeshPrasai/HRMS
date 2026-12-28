'use client';

import { useState } from 'react';

export interface EmployeeRow {
  id: string;
  first_name: string;
  last_name: string;
  employee_id?: string;
  job_title?: string;
  employment_status?: string;
  work_location?: string;
  department?: { name?: string; division?: { name?: string } | null } | null;
}

export const fullName = (e: EmployeeRow) => `${e.first_name} ${e.last_name}`.trim();

const FILTERS: { label: string; get: (e: EmployeeRow) => string | undefined }[] = [
  { label: 'Department', get: (e) => e.department?.name },
  { label: 'Division', get: (e) => e.department?.division?.name },
  { label: 'Employment Status', get: (e) => e.employment_status },
  { label: 'Job Title', get: (e) => e.job_title },
  { label: 'Location', get: (e) => e.work_location },
];

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

interface Props {
  levelName: string;
  /** Employees not yet in the level. */
  candidates: EmployeeRow[];
  /** Names of the access levels an employee is already in. */
  levelOf: (employeeId: string) => string;
  onClose: () => void;
  onAdd: (ids: string[]) => void;
}

export default function AddEmployeesModal({ levelName, candidates, levelOf, onClose, onAdd }: Props) {
  const [many, setMany] = useState(false);
  const [single, setSingle] = useState('');

  const [chosen, setChosen] = useState<string[]>([]);
  const [markedLeft, setMarkedLeft] = useState<string[]>([]);
  const [markedRight, setMarkedRight] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [filter, setFilter] = useState<{ category: string; value: string } | null>(null);

  const q = search.trim().toLowerCase();
  const available = candidates.filter((e) => {
    if (chosen.includes(e.id)) return false;
    if (filter && FILTERS.find((f) => f.label === filter.category)?.get(e) !== filter.value) return false;
    return !q || fullName(e).toLowerCase().includes(q);
  });
  const selected = candidates.filter((e) => chosen.includes(e.id));

  const valuesFor = (label: string) => {
    const get = FILTERS.find((f) => f.label === label)!.get;
    return Array.from(new Set(candidates.map(get).filter((v): v is string => !!v))).sort();
  };

  // Highlights are dropped after every move so hidden rows are never moved by accident.
  const move = (next: string[]) => {
    setChosen(next);
    setMarkedLeft([]);
    setMarkedRight([]);
  };
  const addIds = (ids: string[]) => move([...chosen, ...ids]);
  const removeIds = (ids: string[]) => move(chosen.filter((id) => !ids.includes(id)));

  const shownMarkedLeft = markedLeft.filter((id) => available.some((e) => e.id === id));
  const ids = many ? chosen : single ? [single] : [];

  const arrow = (symbol: string, label: string, disabled: boolean, onClick: () => void) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-10 items-center justify-center rounded-full border border-gray-400 bg-white text-lg text-gray-800 hover:border-green-800 hover:bg-green-50 disabled:opacity-40"
    >
      {symbol}
    </button>
  );

  const row = (e: EmployeeRow, marked: boolean, onClick: () => void, onDoubleClick: () => void) => (
    <li key={e.id}>
      <button
        type="button"
        aria-pressed={marked}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        className={`flex w-full select-none items-center justify-between gap-2 px-4 py-3 text-left text-sm ${
          marked ? 'bg-green-50 text-green-900' : 'text-gray-900 hover:bg-gray-50'
        }`}
      >
        <span>{fullName(e)}</span>
        <span className="text-gray-500">{levelOf(e.id)}</span>
      </button>
    </li>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`flex max-h-full w-full flex-col overflow-y-auto rounded-xl bg-white shadow-2xl ${many ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h3 className="text-xl font-bold text-green-800">{many ? 'Add Employees' : 'Add Employee'}</h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 bg-white text-gray-600 hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <div className="flex items-center gap-3 border-b border-gray-200 pb-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-xl text-green-800">👤</div>
            <span className="font-serif text-lg font-semibold text-gray-900">{levelName}</span>
          </div>

          {!many ? (
            <div>
              <label htmlFor="add-employee" className="mb-2 block text-sm text-gray-900">
                Who would you like to add to {levelName}?
              </label>
              <select
                id="add-employee"
                value={single}
                onChange={(e) => setSingle(e.target.value)}
                className="w-64 rounded-lg border border-green-700 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-700"
              >
                <option value="">-Select-</option>
                {candidates.map((e) => (
                  <option key={e.id} value={e.id}>
                    {fullName(e)} {e.employee_id ? `(${e.employee_id})` : ''}
                  </option>
                ))}
              </select>
              {candidates.length === 0 && <p className="mt-2 text-xs text-gray-500">Everyone is already in this level.</p>}
            </div>
          ) : (
            <div>
              <p className="mb-3 text-sm text-gray-700">Select the Employees you&apos;d like to add to {levelName}:</p>
              <div className="flex items-stretch gap-4">
                {/* Available */}
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="mb-2 text-sm text-gray-900">Available Employees</div>
                  <div className="flex h-96 flex-col rounded-xl border border-gray-300">
                    <div className="space-y-2 rounded-t-xl border-b border-gray-200 bg-gray-50 p-4">
                      <div className="relative">
                        <div className="flex items-center rounded-lg border border-green-800 bg-white text-sm">
                          <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={menuOpen}
                            onClick={() => {
                              setMenuOpen((o) => !o);
                              setCategory('');
                            }}
                            className="flex-1 truncate px-3 py-2 text-left text-gray-800"
                          >
                            {filter ? filter.value : '-Select-'}
                          </button>
                          {filter && (
                            <button
                              type="button"
                              aria-label="Clear filter"
                              onClick={() => {
                                setFilter(null);
                                setMarkedLeft([]);
                              }}
                              className="px-2 text-gray-600 hover:text-gray-900"
                            >
                              ✕
                            </button>
                          )}
                          <span className="border-l border-gray-300 px-3 text-xs text-gray-600" aria-hidden>
                            ▾
                          </span>
                        </div>

                        {menuOpen && (
                          <div className="absolute left-0 top-full z-20 mt-1 flex items-start gap-1">
                            <ul className="w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                              {FILTERS.map((f) => (
                                <li key={f.label}>
                                  <button
                                    type="button"
                                    onMouseEnter={() => setCategory(f.label)}
                                    onClick={() => setCategory(f.label)}
                                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm ${
                                      category === f.label ? 'bg-gray-100' : 'hover:bg-gray-50'
                                    }`}
                                  >
                                    {f.label} <span className="text-xs">▶</span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                            {category && (
                              <ul className="max-h-52 w-48 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                                {valuesFor(category).length === 0 && <li className="px-4 py-2.5 text-sm text-gray-500">Nothing to choose</li>}
                                {valuesFor(category).map((value) => (
                                  <li key={value}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setFilter({ category, value });
                                        setMenuOpen(false);
                                        setMarkedLeft([]);
                                      }}
                                      className="block w-full px-4 py-2.5 text-left text-sm hover:bg-gray-100"
                                    >
                                      {value}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search..."
                        aria-label="Search available employees"
                        className="w-full rounded-lg border border-gray-400 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-green-700"
                      />
                    </div>
                    {available.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center px-4 text-center text-sm text-gray-500">
                        No employees match this filter.
                      </div>
                    ) : (
                      <ul className="min-h-0 flex-1 divide-y divide-gray-200 overflow-y-auto">
                        {available.map((e) =>
                          row(
                            e,
                            markedLeft.includes(e.id),
                            () => setMarkedLeft((m) => toggle(m, e.id)),
                            () => addIds([e.id]),
                          ),
                        )}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center gap-2 pt-6">
                  {arrow('»', 'Add all shown', available.length === 0, () => addIds(available.map((e) => e.id)))}
                  {arrow('›', 'Add highlighted', shownMarkedLeft.length === 0, () => addIds(shownMarkedLeft))}
                  {arrow('‹', 'Remove highlighted', markedRight.length === 0, () => removeIds(markedRight))}
                  {arrow('«', 'Remove all', chosen.length === 0, () => move([]))}
                </div>

                {/* Selected */}
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="mb-2 text-sm text-gray-900">Selected Employees</div>
                  <div className="flex h-96 flex-col overflow-hidden rounded-xl border border-gray-300">
                    {selected.length === 0 ? (
                      <div className="flex flex-1 flex-col items-center justify-center bg-gray-50 px-6 text-center text-sm text-gray-600">
                        <span className="mb-3 text-5xl" aria-hidden>
                          👤
                        </span>
                        You haven&apos;t added any employees yet.
                      </div>
                    ) : (
                      <ul className="min-h-0 flex-1 divide-y divide-gray-200 overflow-y-auto">
                        {selected.map((e) =>
                          row(
                            e,
                            markedRight.includes(e.id),
                            () => setMarkedRight((m) => toggle(m, e.id)),
                            () => removeIds([e.id]),
                          ),
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-4">
          <button type="button" onClick={() => setMany((m) => !m)} className="text-sm font-medium text-gray-800 hover:underline">
            {many ? 'Add a Single Employee' : 'Add Many Employees'}
          </button>
          <div className="flex items-center gap-4">
            <button type="button" onClick={onClose} className="text-sm font-medium text-blue-700 hover:underline">
              Cancel
            </button>
            <button
              type="button"
              disabled={ids.length === 0}
              onClick={() => onAdd(ids)}
              className="rounded-full bg-green-800 px-5 py-2 text-sm font-semibold text-white hover:bg-green-900 disabled:bg-gray-200 disabled:text-gray-500"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
