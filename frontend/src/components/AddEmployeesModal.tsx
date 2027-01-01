'use client';

import { useState } from 'react';
import { CalendarHeart } from '@/components/CategoryGlyph';
import EffectiveDateInput from '@/components/EffectiveDateInput';

export interface EmployeeRow {
  id: string;
  first_name: string;
  last_name: string;
  employee_id?: string;
  gender?: string | null;
  job_title?: string;
  employment_status?: string;
  work_location?: string;
  department?: { name?: string; division?: { name?: string } | null } | null;
}

export const fullName = (e: EmployeeRow) => `${e.first_name} ${e.last_name}`.trim();

export const FILTERS: { label: string; get: (e: EmployeeRow) => string | undefined }[] = [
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
  /** `effective` is only passed in policy mode: 'hire', or a yyyy-mm-dd date. */
  onAdd: (ids: string[], effective?: string) => void;
  /** "Add Employees To Policy" mode: two lists and the date the policy starts for them. */
  forPolicy?: boolean;
  /**
   * "Choose Specific Employees" mode: two lists only, starting with these ids selected.
   * Save returns the whole selection, so candidates must include them.
   */
  initial?: string[];
}

export default function AddEmployeesModal({ levelName, candidates, levelOf, onClose, onAdd, initial, forPolicy = false }: Props) {
  const choosing = initial !== undefined;
  const [many, setMany] = useState(choosing || forPolicy);
  const [fromHire, setFromHire] = useState(false);
  // en-CA writes today's local date as yyyy-mm-dd.
  const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [single, setSingle] = useState('');

  const [chosen, setChosen] = useState<string[]>(initial ?? []);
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

  const recalculated = (
    <p className="flex items-center gap-2 text-sky-700">
      <span aria-hidden className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-700 text-[10px] font-bold text-white">
        i
      </span>
      Accruals will be recalculated from this date forward.
    </p>
  );

  const arrow = (symbol: string, label: string, disabled: boolean, onClick: () => void) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-10 items-center justify-center rounded-full border border-gray-400 bg-white text-lg text-gray-800 hover:border-indigo-600 hover:bg-indigo-50 disabled:opacity-40"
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
          marked ? 'bg-indigo-50 header-text' : 'text-gray-900 hover:bg-gray-50'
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
          <h3 className="text-xl font-bold header-text">{forPolicy ? 'Add Employees To Policy' : choosing ? 'Choose Specific Employees' : many ? 'Add Employees' : 'Add Employee'}</h3>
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
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-xl header-text">{forPolicy ? <CalendarHeart className="h-6 w-6" /> : '👤'}</div>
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
                className="w-64 rounded-lg border border-indigo-600 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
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
              {!choosing && !forPolicy && <p className="mb-3 text-sm text-gray-700">Select the Employees you&apos;d like to add to {levelName}:</p>}
              <div className="flex items-stretch gap-4">
                {/* Available */}
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="mb-2 text-sm text-gray-900">Available Employees</div>
                  <div className="flex h-96 flex-col rounded-xl border border-gray-300">
                    <div className="space-y-2 rounded-t-xl border-b border-gray-200 bg-gray-50 p-4">
                      <div
                        className="relative"
                        onBlur={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMenuOpen(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setMenuOpen(false);
                        }}
                      >
                        <div className="flex items-center rounded-lg border border-indigo-600 bg-white text-sm">
                          <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={menuOpen}
                            onClick={(e) => {
                              // Safari does not focus buttons on click; the outside-click close needs it.
                              e.currentTarget.focus();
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
                          <div className="absolute left-0 top-full z-20 mt-1">
                            <ul className="w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                              {FILTERS.map((f) => (
                                <li key={f.label} className="relative">
                                  <button
                                    type="button"
                                    onMouseEnter={() => setCategory(f.label)}
                                    onClick={(e) => {
                                      e.currentTarget.focus();
                                      setCategory(f.label);
                                    }}
                                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm ${
                                      category === f.label ? 'bg-gray-100' : 'hover:bg-gray-50'
                                    }`}
                                  >
                                    {f.label} <span className="text-xs">▶</span>
                                  </button>
                                  {category === f.label && (
                                    <ul className="absolute left-full top-0 z-10 ml-1 max-h-52 w-48 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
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
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search..."
                        aria-label="Search available employees"
                        className="w-full rounded-lg border border-gray-400 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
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
                        <svg viewBox="0 0 24 24" className="mb-3 h-20 w-20 text-gray-500" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
                          <path d="M12 22a10 10 0 100-20 10 10 0 000 20zM12 12.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM5.500 19c1-2.500 3.500-3.500 6.500-3.500s5.500 1 6.500 3.500" />
                        </svg>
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

          {forPolicy && (
            <fieldset className="space-y-2 text-sm text-gray-900">
              <legend className="mb-2">Policy becomes effective on...</legend>
              {[true, false].map((hire) => (
                <div key={String(hire)} className="flex flex-wrap items-center gap-3">
                  <label className={`flex items-center gap-2 ${fromHire === hire ? 'font-semibold' : ''}`}>
                    <input type="radio" name="effective" checked={fromHire === hire} onChange={() => setFromHire(hire)} className="h-4 w-4 accent-indigo-600" />
                    {hire ? 'Hire Date' : 'Specific Date'}
                  </label>
                  {hire && fromHire && recalculated}
                </div>
              ))}
              {!fromHire && (
                <div className="ml-6 flex flex-wrap items-center gap-3">
                  <EffectiveDateInput value={date} onChange={setDate} />
                  {recalculated}
                </div>
              )}
            </fieldset>
          )}
        </div>

        <div className={`flex items-center border-t border-gray-200 bg-gray-50 px-6 py-4 ${choosing || forPolicy ? 'justify-end' : 'justify-between'}`}>
          {!choosing && !forPolicy && (
            <button type="button" onClick={() => setMany((m) => !m)} className="text-sm font-medium text-gray-800 hover:underline">
              {many ? 'Add a Single Employee' : 'Add Many Employees'}
            </button>
          )}
          <div className="flex items-center gap-4">
            <button type="button" onClick={onClose} className="text-sm font-medium header-text hover:underline">
              Cancel
            </button>
            <button
              type="button"
              disabled={(ids.length === 0 && !initial?.length) || (forPolicy && !fromHire && !date)}
              onClick={() => onAdd(ids, forPolicy ? (fromHire ? 'hire' : date) : undefined)}
              className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-500"
            >
              {choosing || forPolicy ? 'Save' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
