'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BS_FIRST_YEAR,
  BS_LAST_YEAR,
  BS_MONTH_NAMES,
  BsDate,
  adToBs,
  bsMonthLength,
  bsToAd,
  isProjectedYear,
} from '@/lib/bsCalendar';

/**
 * Shared date picker with an English (AD) / Nepali (BS) calendar toggle.
 * value / onChange always use an AD ISO string (YYYY-MM-DD); the BS calendar only changes how it is shown.
 * The chosen calendar is remembered (localStorage) and shared by every picker.
 */

const MODE_KEY = 'datePickerCalendar';
const MODE_EVENT = 'date-picker-calendar-changed';
const AD_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const AD_MIN_YEAR = 1944;
const AD_MAX_YEAR = 2100;

type Mode = 'AD' | 'BS';

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (dt: Date) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const isoToBs = (iso: string): BsDate | null => (iso ? adToBs(fromIso(iso)) : null);

interface Cell {
  label: number;
  iso: string;
}

function buildMonth(mode: Mode, y: number, m: number): { lead: number; cells: Cell[] } {
  if (mode === 'AD') {
    const count = new Date(y, m + 1, 0).getDate();
    return {
      lead: new Date(y, m, 1).getDay(),
      cells: Array.from({ length: count }, (_, i) => ({ label: i + 1, iso: toIso(new Date(y, m, i + 1)) })),
    };
  }
  const count = bsMonthLength(y, m);
  return {
    lead: bsToAd({ year: y, month: m, day: 1 }).getDay(),
    cells: Array.from({ length: count }, (_, i) => ({
      label: i + 1,
      iso: toIso(bsToAd({ year: y, month: m, day: i + 1 })),
    })),
  };
}

export function useCalendarMode(): [Mode, (m: Mode) => void] {
  const [mode, setModeState] = useState<Mode>('AD');
  useEffect(() => {
    const read = () => setModeState(localStorage.getItem(MODE_KEY) === 'BS' ? 'BS' : 'AD');
    read();
    window.addEventListener(MODE_EVENT, read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener(MODE_EVENT, read);
      window.removeEventListener('storage', read);
    };
  }, []);
  const setMode = (m: Mode) => {
    localStorage.setItem(MODE_KEY, m);
    setModeState(m);
    window.dispatchEvent(new Event(MODE_EVENT));
  };
  return [mode, setMode];
}

function NepalFlag({ className = 'h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} role="img" aria-label="Nepal flag">
      <path d="M2 2 L34 22 H15 L34 46 H2 Z" fill="#DC143C" stroke="#003893" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="10" cy="14" r="3" fill="#fff" />
      <circle cx="10" cy="34" r="4" fill="#fff" />
    </svg>
  );
}

function UsaFlag({ className = 'h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 20" className={`${className} rounded-[2px] border border-gray-200`} role="img" aria-label="USA flag">
      <rect width="38" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="38" height={20 / 13} fill="#B22234" />
      ))}
      <rect width="16" height={(7 * 20) / 13} fill="#3C3B6E" />
    </svg>
  );
}

const CalendarFlag = ({ mode, className }: { mode: Mode; className?: string }) =>
  mode === 'BS' ? <NepalFlag className={className} /> : <UsaFlag className={className} />;

interface Props {
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
  required?: boolean;
  min?: string;
  max?: string;
  name?: string;
  className?: string;
  placeholder?: string;
}

export default function DatePicker({
  value,
  onChange,
  disabled,
  required,
  min,
  max,
  name,
  className = '',
  placeholder = 'Select date',
}: Props) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useCalendarMode();
  const [view, setView] = useState<{ y: number; m: number }>({ y: 0, m: 0 });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // The month the calendar opens on: the selected date, else today.
  const anchorView = (m: Mode, iso: string) => {
    const base = iso || toIso(new Date());
    if (m === 'AD') {
      const d = fromIso(base);
      return { y: d.getFullYear(), m: d.getMonth() };
    }
    const bs = isoToBs(base) || isoToBs(toIso(new Date()))!;
    return { y: bs.year, m: bs.month };
  };

  const openPicker = () => {
    if (disabled) return;
    setView(anchorView(mode, value));
    setOpen(true);
  };

  const toggleMode = () => {
    const next: Mode = mode === 'AD' ? 'BS' : 'AD';
    setMode(next);
    setView(anchorView(next, value));
  };

  const minYear = mode === 'AD' ? AD_MIN_YEAR : BS_FIRST_YEAR;
  const maxYear = mode === 'AD' ? AD_MAX_YEAR : BS_LAST_YEAR;

  const shift = (delta: number) => {
    const total = view.y * 12 + view.m + delta;
    const y = Math.floor(total / 12);
    if (y < minYear || y > maxYear) return;
    setView({ y, m: total - y * 12 });
  };

  const display = () => {
    if (!value) return '';
    if (mode === 'AD') return value;
    const bs = isoToBs(value);
    return bs ? `${bs.year}-${pad(bs.month + 1)}-${pad(bs.day)}` : value;
  };

  const { lead, cells } = open ? buildMonth(mode, view.y, view.m) : { lead: 0, cells: [] as Cell[] };
  const today = toIso(new Date());
  const monthNames = mode === 'AD' ? AD_MONTHS : BS_MONTH_NAMES;
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  const blocked = (iso: string) => (!!min && iso < min) || (!!max && iso > max);
  const selectClass = 'bg-transparent text-sm font-semibold text-gray-900 hover:bg-gray-100 rounded px-1 py-0.5 cursor-pointer outline-none';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={openPicker}
        disabled={disabled}
        className={`flex items-center justify-between gap-2 text-left ${className}`}
      >
        <span className={value ? '' : 'text-gray-400'}>{display() || placeholder}</span>
        <span className="flex items-center gap-2" aria-hidden="true">
          <CalendarFlag mode={mode} className="h-4" />
          <span>📅</span>
        </span>
      </button>

      {/* Lets the browser's native "required" validation block form submit. */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          name={name}
          value={value}
          onChange={() => {}}
          className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
        />
      )}

      {open && (
        <div className="absolute left-0 top-full mt-1 z-[60] w-72 bg-white border border-gray-200 rounded-lg shadow-xl p-3 text-gray-900">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={toggleMode}
              className="px-3 py-0.5 rounded bg-gray-100 text-xs font-bold text-indigo-600 hover:bg-gray-200"
              title={mode === 'AD' ? 'Switch to Nepali calendar (BS)' : 'Switch to English calendar (AD)'}
            >
              {mode === 'AD' ? 'NE' : 'EN'}
            </button>
            <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
              <CalendarFlag mode={mode} className="h-3.5" />
              {mode === 'AD' ? 'English calendar (AD)' : 'Nepali calendar (BS)'}
            </span>
          </div>

          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => shift(-1)} className="w-7 h-7 rounded hover:bg-gray-100">‹</button>
            <div className="flex items-center gap-1">
              <select value={view.m} onChange={(e) => setView({ ...view, m: Number(e.target.value) })} className={selectClass}>
                {monthNames.map((n, i) => (
                  <option key={n} value={i}>{n}</option>
                ))}
              </select>
              <select value={view.y} onChange={(e) => setView({ ...view, y: Number(e.target.value) })} className={selectClass}>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button type="button" onClick={() => shift(1)} className="w-7 h-7 rounded hover:bg-gray-100">›</button>
          </div>

          <div className="grid grid-cols-7 text-center text-xs text-gray-500 mb-1">
            {WEEKDAYS.map((w) => <span key={w} className="py-1">{w}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
            {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
            {cells.map((c) => {
              const selected = c.iso === value;
              return (
                <button
                  type="button"
                  key={c.iso}
                  disabled={blocked(c.iso)}
                  onClick={() => {
                    onChange(c.iso);
                    setOpen(false);
                  }}
                  className={`mx-auto w-8 h-8 rounded-full ${
                    selected
                      ? 'bg-indigo-600 text-white'
                      : c.iso === today
                      ? 'border border-indigo-400 text-indigo-600'
                      : 'text-gray-800 hover:bg-gray-100'
                  } disabled:text-gray-300 disabled:hover:bg-transparent`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          {mode === 'BS' && isProjectedYear(view.y) && (
            <p className="mt-2 text-[11px] text-amber-600">
              Projected calendar data for {view.y} BS; days may differ by one from the official calendar.
            </p>
          )}

          <div className="flex justify-between mt-2 pt-2 border-t border-gray-100 text-xs">
            <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="text-indigo-600 hover:underline">
              Clear
            </button>
            <button
              type="button"
              disabled={blocked(today)}
              onClick={() => { onChange(today); setOpen(false); }}
              className="text-indigo-600 hover:underline disabled:text-gray-300"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
