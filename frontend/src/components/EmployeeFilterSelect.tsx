'use client';

import { useState } from 'react';
import { EmployeeRow, FILTERS } from '@/components/AddEmployeesModal';

interface Props {
  employees: EmployeeRow[];
  /** Text of the current choice; '' shows -Select-. */
  value?: string;
  /** Show a round + button, for adding another choice, instead of a box. */
  add?: boolean;
  /** Categories not to offer because they are already chosen. */
  used?: string[];
  /** Whether to offer "Specific people". */
  specific?: boolean;
  /** Shows a ✕ in the box. */
  onClear?: () => void;
  /** Makes this the box for one chosen category: its values open directly and several can be ticked. */
  category?: string;
  /** The ticked values of that category. */
  selected?: string[];
  onFilter: (category: string, value: string) => void;
  onSpecific: () => void;
}

const item = 'flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm text-gray-900';

/** Dropdown with a flyout of values per employee attribute, plus "Specific people". */
export default function EmployeeFilterSelect({ employees, value, add, used = [], specific = true, category: boxCategory, selected = [], onFilter, onSpecific, onClear }: Props) {
  const [open, setOpen] = useState(false);
  const [hovered, setCategory] = useState('');
  const category = boxCategory ?? hovered;

  const get = FILTERS.find((f) => f.label === category)?.get;
  const values = get ? Array.from(new Set(employees.map(get).filter((v): v is string => !!v))).sort() : [];

  const close = () => {
    setOpen(false);
    setCategory('');
  };

  const categories = FILTERS.filter((f) => !used.includes(f.label));
  const toggle = (button: HTMLButtonElement) => {
    // Safari does not focus buttons on click; the outside-click close needs it.
    button.focus();
    if (open) close();
    else setOpen(true);
  };

  return (
    <div
      className={`relative ${add ? '' : 'w-56'}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      {add ? (
        <button
          type="button"
          aria-label="Add another"
          title="Add another"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={(e) => toggle(e.currentTarget)}
          className="flex h-9 w-11 items-center justify-center rounded-full border border-gray-400 bg-white text-lg text-gray-800 hover:border-indigo-600 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
        >
          ⊕
        </button>
      ) : (
        <div className="flex items-center rounded-lg border border-gray-400 bg-white text-sm focus-within:border-indigo-600 focus-within:ring-1 focus-within:ring-indigo-600">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={(e) => toggle(e.currentTarget)}
            className="min-w-0 flex-1 truncate px-3 py-2 text-left text-gray-900 focus:outline-none"
          >
            {value || '-Select-'}
          </button>
          {onClear && (
            <button type="button" aria-label={`Remove ${value}`} onClick={onClear} className="px-2 text-gray-600 hover:text-gray-900">
              ✕
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            onClick={(e) => toggle(e.currentTarget)}
            className="border-l border-gray-300 px-3 py-2 text-xs text-gray-600"
          >
            ▾
          </button>
        </div>
      )}

      {open && boxCategory && (
        <ul
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 top-full z-30 mt-1 max-h-60 w-56 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
          {values.map((v) => (
            <li key={v}>
              <label className="flex cursor-pointer items-center gap-2 px-4 py-2 text-sm text-gray-900 hover:bg-gray-100">
                <input
                  type="checkbox"
                  checked={selected.includes(v)}
                  // Keeps focus inside so the list stays open while ticking.
                  onClick={(e) => e.currentTarget.focus()}
                  onChange={() => onFilter(boxCategory, v)}
                  className="h-4 w-4 accent-indigo-600"
                />
                {v}
              </label>
            </li>
          ))}
        </ul>
      )}

      {open && !boxCategory && (
        <div className="absolute left-0 top-full z-30 mt-1">
          <ul className="w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
            {categories.map((f) => (
              <li key={f.label} className="relative">
                <button
                  type="button"
                  aria-expanded={category === f.label}
                  onMouseEnter={() => setCategory(f.label)}
                  onClick={(e) => {
                    e.currentTarget.focus();
                    setCategory(f.label);
                  }}
                  className={`${item} ${category === f.label ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                >
                  {f.label}
                  <span className="text-xs" aria-hidden>
                    ▶
                  </span>
                </button>
                {category === f.label && (
                  <ul className="absolute left-full top-0 z-10 ml-1 max-h-60 w-48 shrink-0 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                    {values.length === 0 && <li className="px-4 py-2 text-sm text-gray-500">Nothing to choose</li>}
                    {values.map((v) => (
                      <li key={v}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            close();
                            onFilter(category, v);
                          }}
                          className={`${item} hover:bg-gray-100`}
                        >
                          {v}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
            {specific && (
              <li className={categories.length ? 'mt-1 border-t border-gray-200 pt-1' : ''}>
                <button
                  type="button"
                  onMouseEnter={() => setCategory('')}
                  onClick={() => {
                    close();
                    onSpecific();
                  }}
                  className={`${item} hover:bg-gray-50`}
                >
                  Specific people
                </button>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
