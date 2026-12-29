'use client';

import { useState } from 'react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;

/** Date box with a calendar that opens above it. Values are yyyy-mm-dd. */
export default function EffectiveDateInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  // The month on show, counted from year 0 so the arrows can cross years.
  const [view, setView] = useState(0);
  const year = Math.floor(view / 12);
  const month = view % 12;

  const toggle = () => {
    const [y, m] = value.split('-').map(Number);
    setView(y * 12 + m - 1);
    setOpen((o) => !o);
  };

  const thisYear = new Date().getFullYear();
  const first = Math.min(thisYear - 60, year);
  const years = Array.from({ length: Math.max(thisYear + 10, year) - first + 1 }, (_, i) => first + i);

  const arrow = (step: number, label: string, symbol: string) => (
    <button type="button" aria-label={label} onClick={() => setView(view + step)} className="flex h-8 w-10 shrink-0 items-center justify-center rounded-full border border-gray-400 bg-white text-[10px] hover:bg-gray-100">
      {symbol}
    </button>
  );

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        e.stopPropagation();
        setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={`Effective date, ${value}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          // Safari does not focus buttons on click; the outside-click close needs it.
          e.currentTarget.focus();
          toggle();
        }}
        className="flex items-center rounded-lg border border-gray-400 bg-white text-sm text-gray-900"
      >
        <span className="w-36 px-3 py-2 text-left">{value}</span>
        <span className="border-l border-gray-300 px-3 py-2">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M7 2v3M17 2v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" />
          </svg>
        </span>
      </button>

      {open && (
        // preventDefault keeps focus on the field while clicking blank parts of the calendar.
        <div
          role="dialog"
          aria-label="Choose a date"
          onMouseDown={(e) => {
            if (!(e.target as HTMLElement).closest('select, button')) e.preventDefault();
          }}
          className="absolute bottom-full left-28 z-30 mb-2 w-80 rounded-lg border border-gray-200 bg-white p-1 text-gray-900 shadow-xl"
        >
          <div className="rounded-t-md bg-gray-50 px-3 pb-2 pt-3">
            <div className="flex items-center justify-between gap-2">
              {arrow(-1, 'Previous month', '◀')}
              <select aria-label="Month" value={month} onChange={(e) => setView(year * 12 + Number(e.target.value))} className="rounded-full border border-gray-400 bg-white px-3 py-1 text-sm">
                {MONTHS.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
              <select aria-label="Year" value={year} onChange={(e) => setView(Number(e.target.value) * 12 + month)} className="rounded-full border border-gray-400 bg-white px-3 py-1 text-sm">
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {arrow(1, 'Next month', '▶')}
            </div>
            <div className="mt-3 grid grid-cols-7 text-center text-xs font-semibold text-gray-600" aria-hidden>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                <span key={i}>{day}</span>
              ))}
            </div>
          </div>
          {/* Room for six weeks, so the calendar does not change height between months. */}
          <div className="grid h-72 grid-cols-7 content-start gap-y-1 py-2 text-center text-sm">
            {Array.from({ length: new Date(year, month, 1).getDay() }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => {
              const iso = toIso(year, month, i + 1);
              return (
                <button
                  key={iso}
                  type="button"
                  aria-label={iso}
                  aria-pressed={iso === value}
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`mx-auto h-10 w-10 rounded-lg ${iso === value ? 'bg-indigo-600 font-bold text-white' : 'hover:bg-gray-100'}`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
