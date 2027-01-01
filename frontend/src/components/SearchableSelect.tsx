'use client';

import { KeyboardEvent, useEffect, useRef, useState } from 'react';

interface Option {
  value: string;
  label: string;
}

interface Props {
  options: Option[];
  value: string;
  /** Runs only when a different option is chosen, like a native select. */
  onChange: (value: string) => void;
  /** Shown when no option matches the value. */
  placeholder?: string;
  ariaLabel: string;
  /** Classes for the closed box. */
  className?: string;
  /** Opens the list above the box, for a box near the bottom of the window. */
  up?: boolean;
}

/** A dropdown with a search box. Arrow keys move, Enter chooses, Escape closes. */
export default function SearchableSelect({ options, value, onChange, placeholder = 'Select…', ariaLabel, className = '', up }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const term = search.trim().toLowerCase();
  const shown = options.filter((o) => o.label.toLowerCase().includes(term));
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    (list.current?.children[active] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const show = () => {
    setSearch('');
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  const choose = (option: Option) => {
    if (option.value !== value) onChange(option.value);
    close();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.min(Math.max(i + (e.key === 'ArrowDown' ? 1 : -1), 0), Math.max(shown.length - 1, 0)));
    } else if (e.key === 'Enter') {
      e.preventDefault(); // Enter must not submit the form around the box.
      if (shown[active]) choose(shown[active]);
    } else if (e.key === 'Escape') {
      e.stopPropagation(); // Closes the list only, not a pop-up window around it.
      close();
    }
  };

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={(e) => {
          // Safari does not focus buttons on click; the outside-click close needs it.
          e.currentTarget.focus();
          if (open) setOpen(false);
          else show();
        }}
        className={`flex items-center justify-between gap-2 bg-white text-left ${className}`}
      >
        <span className={`truncate ${selected ? '' : 'text-gray-500'}`}>{selected?.label ?? placeholder}</span>
        <span aria-hidden className="text-xs text-gray-600">▾</span>
      </button>

      {open && (
        // preventDefault keeps focus in the search box while clicking inside the list.
        <div
          onMouseDown={(e) => {
            if (!(e.target as HTMLElement).closest('input')) e.preventDefault();
          }}
          className={`absolute left-0 z-40 w-full min-w-[13rem] rounded-lg border border-gray-200 bg-white shadow-lg ${up ? 'bottom-full mb-1' : 'top-full mt-1'}`}
        >
          <div className="border-b border-gray-200 p-2">
            <input
              autoFocus
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search…"
              aria-label={`Search ${ariaLabel}`}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <ul ref={list} role="listbox" className="max-h-56 overflow-y-auto overscroll-contain py-1">
            {shown.map((o, i) => (
              <li
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
                className={`cursor-pointer px-4 py-2 text-sm text-gray-800 ${i === active ? 'bg-gray-100' : ''} ${o.value === value ? 'font-semibold' : ''}`}
              >
                {o.label}
              </li>
            ))}
          </ul>
          {!shown.length && <p className="px-4 pb-3 text-sm text-gray-500">{options.length ? 'No matches.' : 'Nothing to choose.'}</p>}
        </div>
      )}
    </div>
  );
}
