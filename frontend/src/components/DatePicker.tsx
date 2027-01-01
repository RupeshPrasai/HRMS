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
 * Shared date and date range pickers with an English (AD) / Nepali (BS) calendar toggle.
 * value / onChange always use an AD ISO string (YYYY-MM-DD); the BS calendar only changes how it is shown.
 * The chosen calendar is remembered (localStorage) and shared by every picker.
 */

const MODE_KEY = 'datePickerCalendar';
const MODE_EVENT = 'date-picker-calendar-changed';
const AD_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const WEEKDAYS_LONG = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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

// The month a calendar opens on: the given date, else today.
const anchorView = (m: Mode, iso: string) => {
  const base = iso || toIso(new Date());
  if (m === 'AD') {
    const d = fromIso(base);
    return { y: d.getFullYear(), m: d.getMonth() };
  }
  const bs = isoToBs(base) || isoToBs(toIso(new Date()))!;
  return { y: bs.year, m: bs.month };
};

export const showDate = (mode: Mode, iso: string) => {
  if (!iso || mode === 'AD') return iso;
  const bs = isoToBs(iso);
  return bs ? `${bs.year}-${pad(bs.month + 1)}-${pad(bs.day)}` : iso;
};

/** Open state of a popup calendar; it closes on an outside click or Escape. */
function usePopup() {
  const [open, setOpen] = useState(false);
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
  return { open, setOpen, ref };
}

interface CalendarProps {
  mode: Mode;
  onToggleMode: () => void;
  view: { y: number; m: number };
  setView: (v: { y: number; m: number }) => void;
  isSelected: (iso: string) => boolean;
  isBetween?: (iso: string) => boolean;
  blocked: (iso: string) => boolean;
  onPick: (iso: string) => void;
  footer: React.ReactNode;
}

/** The popup month grid shared by the single date and date range pickers. */
function CalendarPopup({ mode, onToggleMode, view, setView, isSelected, isBetween, blocked, onPick, footer }: CalendarProps) {
  const minYear = mode === 'AD' ? AD_MIN_YEAR : BS_FIRST_YEAR;
  const maxYear = mode === 'AD' ? AD_MAX_YEAR : BS_LAST_YEAR;

  const shift = (delta: number) => {
    const total = view.y * 12 + view.m + delta;
    const y = Math.floor(total / 12);
    if (y < minYear || y > maxYear) return;
    setView({ y, m: total - y * 12 });
  };

  const { lead, cells } = buildMonth(mode, view.y, view.m);
  const today = toIso(new Date());
  const monthNames = mode === 'AD' ? AD_MONTHS : BS_MONTH_NAMES;
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);
  const selectClass = 'bg-transparent text-sm font-semibold text-gray-900 hover:bg-gray-100 rounded px-1 py-0.5 cursor-pointer outline-none';

  return (
    <div data-calendar className="absolute left-0 top-full mt-1 z-[60] w-72 bg-white border border-gray-200 rounded-lg shadow-xl p-3 text-gray-900">
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={onToggleMode}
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

      <div data-cal-head className="flex items-center justify-between mb-2">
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

      <div data-cal-week className="grid grid-cols-7 text-center text-xs text-gray-500 mb-1">
        {WEEKDAYS.map((w) => (
          <span key={w} className="py-1">
            {w[0]}
            <span data-cal-weekrest>{w[1]}</span>
          </span>
        ))}
      </div>
      <div data-cal-grid className="grid grid-cols-7 gap-y-1 text-center text-sm">
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {cells.map((c) => {
          const selected = isSelected(c.iso);
          const between = !selected && !!isBetween?.(c.iso);
          return (
            <button
              type="button"
              key={c.iso}
              data-cal-day
              data-selected={selected || undefined}
              data-in-range={between || undefined}
              disabled={blocked(c.iso)}
              onClick={() => onPick(c.iso)}
              className={`mx-auto w-8 h-8 rounded-full ${
                selected
                  ? 'bg-indigo-600 text-white'
                  : between
                  ? 'bg-indigo-100 text-indigo-800'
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

      <div className="flex justify-between mt-2 pt-2 border-t border-gray-100 text-xs">{footer}</div>
    </div>
  );
}

const footerButton = 'text-indigo-600 hover:underline disabled:text-gray-300';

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
  const { open, setOpen, ref } = usePopup();
  const [mode, setMode] = useCalendarMode();
  const [view, setView] = useState<{ y: number; m: number }>({ y: 0, m: 0 });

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

  const pick = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const today = toIso(new Date());
  const blocked = (iso: string) => (!!min && iso < min) || (!!max && iso > max);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        data-date-field
        onClick={openPicker}
        disabled={disabled}
        className={`flex items-center justify-between gap-2 text-left ${className}`}
      >
        <span className={value ? '' : 'text-gray-400'}>{showDate(mode, value) || placeholder}</span>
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
        <CalendarPopup
          mode={mode}
          onToggleMode={toggleMode}
          view={view}
          setView={setView}
          isSelected={(iso) => iso === value}
          blocked={blocked}
          onPick={pick}
          footer={
            <>
              <button type="button" onClick={() => pick('')} className={footerButton}>
                Clear
              </button>
              <button type="button" disabled={blocked(today)} onClick={() => pick(today)} className={footerButton}>
                Today
              </button>
            </>
          }
        />
      )}
    </div>
  );
}

export interface DateRange {
  from: string;
  to: string;
}

interface RangeProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  disabled?: boolean;
  min?: string;
  max?: string;
  className?: string;
  placeholder?: string;
}

/**
 * One field for a start and end date. The first click sets the start, the second the end;
 * clicking an earlier date second swaps them. Values are AD ISO strings, '' when not set.
 */
export function DateRangePicker({
  value,
  onChange,
  disabled,
  min,
  max,
  className = '',
  placeholder = 'Select date range',
}: RangeProps) {
  const { open, setOpen, ref } = usePopup();
  const [mode, setMode] = useCalendarMode();
  const [view, setView] = useState<{ y: number; m: number }>({ y: 0, m: 0 });
  const { from, to } = value;
  const awaitingEnd = !!from && !to;

  const openPicker = () => {
    if (disabled) return;
    setView(anchorView(mode, from));
    setOpen(true);
  };

  const toggleMode = () => {
    const next: Mode = mode === 'AD' ? 'BS' : 'AD';
    setMode(next);
    setView(anchorView(next, from));
  };

  const pick = (iso: string) => {
    if (!awaitingEnd) {
      onChange({ from: iso, to: '' });
      return;
    }
    onChange(iso < from ? { from: iso, to: from } : { from, to: iso });
    setOpen(false);
  };

  const label = from || to ? `${showDate(mode, from) || '…'} → ${showDate(mode, to) || '…'}` : '';

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        data-date-field
        onClick={openPicker}
        disabled={disabled}
        className={`flex items-center justify-between gap-2 text-left ${className}`}
      >
        <span className={label ? '' : 'text-gray-400'}>{label || placeholder}</span>
        <span className="flex items-center gap-2" aria-hidden="true">
          <CalendarFlag mode={mode} className="h-4" />
          <span>📅</span>
        </span>
      </button>

      {open && (
        <CalendarPopup
          mode={mode}
          onToggleMode={toggleMode}
          view={view}
          setView={setView}
          isSelected={(iso) => iso === from || iso === to}
          isBetween={(iso) => !!from && !!to && iso > from && iso < to}
          blocked={(iso) => (!!min && iso < min) || (!!max && iso > max)}
          onPick={pick}
          footer={
            <>
              <button type="button" onClick={() => onChange({ from: '', to: '' })} className={footerButton}>
                Clear
              </button>
              <span className="text-gray-500">{awaitingEnd ? 'Now pick the end date' : 'Pick the start date'}</span>
              <button type="button" onClick={() => setOpen(false)} className={footerButton}>
                Done
              </button>
            </>
          }
        />
      )}
    </div>
  );
}

/** The Sunday that starts the week of the given date. */
export const weekStart = (iso: string) => {
  const d = fromIso(iso);
  d.setDate(d.getDate() - d.getDay());
  return toIso(d);
};
const weekEnd = (start: string) => {
  const d = fromIso(start);
  d.setDate(d.getDate() + 6);
  return toIso(d);
};

interface WeekProps {
  /** The Sunday of the chosen week, as an AD ISO date. */
  value: string;
  onChange: (start: string) => void;
  className?: string;
}

/** A date range that is always one whole week, Sunday to Saturday: picking any day picks its week. */
export function WeekRangePicker({ value, onChange, className = '' }: WeekProps) {
  const { open, setOpen, ref } = usePopup();
  const [mode, setMode] = useCalendarMode();
  const [view, setView] = useState<{ y: number; m: number }>({ y: 0, m: 0 });
  const end = weekEnd(value);

  const openPicker = () => {
    setView(anchorView(mode, value));
    setOpen(true);
  };
  const toggleMode = () => {
    const next: Mode = mode === 'AD' ? 'BS' : 'AD';
    setMode(next);
    setView(anchorView(next, value));
  };
  const pick = (iso: string) => {
    onChange(weekStart(iso));
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" data-date-field aria-label="Week" onClick={openPicker} className={`flex items-center justify-between gap-2 text-left ${className}`}>
        <span className="whitespace-nowrap">{`${showDate(mode, value)} → ${showDate(mode, end)}`}</span>
        <span className="flex items-center gap-2" aria-hidden="true">
          <CalendarFlag mode={mode} className="h-4" />
          <span>📅</span>
        </span>
      </button>

      {open && (
        <CalendarPopup
          mode={mode}
          onToggleMode={toggleMode}
          view={view}
          setView={setView}
          isSelected={(iso) => iso === value || iso === end}
          isBetween={(iso) => iso > value && iso < end}
          blocked={() => false}
          onPick={pick}
          footer={
            <>
              <span className="text-gray-500">Pick any day of the week</span>
              <button type="button" onClick={() => pick(toIso(new Date()))} className={footerButton}>
                This week
              </button>
            </>
          }
        />
      )}
    </div>
  );
}

/** The weekday and day number of a date in the chosen calendar, for a column heading. */
export const dayParts = (mode: Mode, iso: string) => {
  const date = fromIso(iso);
  const bs = mode === 'BS' ? isoToBs(iso) : null;
  return { weekday: WEEKDAYS_LONG[date.getDay()], day: bs ? bs.day : date.getDate() };
};

/** The first and last day of the month holding the date, in the chosen calendar. */
export const monthRange = (mode: Mode, iso: string) => {
  const bs = mode === 'BS' ? isoToBs(iso) : null;
  if (bs) {
    const { year, month } = bs;
    return { start: toIso(bsToAd({ year, month, day: 1 })), end: toIso(bsToAd({ year, month, day: bsMonthLength(year, month) })) };
  }
  const d = fromIso(iso);
  return { start: toIso(new Date(d.getFullYear(), d.getMonth(), 1)), end: toIso(new Date(d.getFullYear(), d.getMonth() + 1, 0)) };
};

/** Month and year dropdowns, in the chosen calendar. Gives back the first day of the month. */
export function MonthPicker({ value, onChange }: { value: string; onChange: (start: string) => void }) {
  const [mode, setMode] = useCalendarMode();
  const view = anchorView(mode, value);
  const first = mode === 'AD' ? AD_MIN_YEAR : BS_FIRST_YEAR;
  const last = mode === 'AD' ? AD_MAX_YEAR : BS_LAST_YEAR;
  const pick = (y: number, m: number) => onChange(mode === 'AD' ? toIso(new Date(y, m, 1)) : toIso(bsToAd({ year: y, month: m, day: 1 })));
  const select = 'px-3 py-2.5 border border-gray-300 rounded-lg bg-white text-sm font-semibold text-gray-900';

  return (
    <div className="flex items-center gap-2">
      <select aria-label="Month" value={view.m} onChange={(e) => pick(view.y, Number(e.target.value))} className={select}>
        {(mode === 'AD' ? AD_MONTHS : BS_MONTH_NAMES).map((name, i) => (
          <option key={name} value={i}>{name}</option>
        ))}
      </select>
      <select aria-label="Year" value={view.y} onChange={(e) => pick(Number(e.target.value), view.m)} className={select}>
        {Array.from({ length: last - first + 1 }, (_, i) => first + i).map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
      <button type="button" onClick={() => setMode(mode === 'AD' ? 'BS' : 'AD')} title={mode === 'AD' ? 'Switch to Nepali calendar (BS)' : 'Switch to English calendar (AD)'} className={`${select} flex items-center gap-2`}>
        <CalendarFlag mode={mode} className="h-4" />
        {mode}
      </button>
    </div>
  );
}
