'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { MouseEvent, useEffect, useMemo, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { addDays, Rotation, todayText } from '@/lib/shifts';
import DataTable from '@/components/DataTable';
import DatePicker, { showDate, dayParts, monthRange, MonthPicker, useCalendarMode, weekStart, WeekRangePicker } from '@/components/DatePicker';
import SearchableSelect from '@/components/SearchableSelect';
import ChangeShiftDialog from './change-shift-dialog';
import { Badge, badges as badgesFor, fallbackBadge } from './codes';
import ShiftTable, { Shift, timesOf } from './shift-table';
import { Assignment, LIST, TARGET_LABEL, TargetType } from './shared';

const OFF = 'off';
const MAX_CHANGES = 1000;
const SPANS = [
  ['day', 'Day'],
  ['week', 'Week'],
  ['month', 'Month'],
] as const;
type Span = (typeof SPANS)[number][0];

interface Day {
  date: string;
  holiday: string | null;
  off: boolean;
  source: TargetType | 'MANUAL' | null;
  changed: boolean;
  shifts: { template_id: string; name: string; start_time: string; end_time: string; second_start_time: string | null; second_end_time: string | null }[];
}
interface Person {
  id: string;
  name: string;
  days: Day[];
}
interface Schedule {
  dates: string[];
  employees: Person[];
  left_out: { name: string; date: string; shift: string }[];
  warnings: { name: string; date: string; text: string }[];
}

const button = 'px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50';
const primary = 'px-4 py-2.5 rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50';
const keyOf = (employeeId: string, date: string) => `${employeeId}|${date}`;

/** Has neither a shift nor a day off on any day shown, so no assignment reaches them. */
const unassigned = (p: Person) => p.days.every((d) => !d.shifts.length && !d.off);

/** Where a person's days come from, so an override is never a surprise. */
function originOf(p: Person) {
  const labels: Record<TargetType, string> = { COMPANY: 'Company default', LOCATION: 'Location shift', DEPARTMENT: 'Department shift', EMPLOYEE: 'Own assignment' };
  const found = Array.from(new Set(p.days.flatMap((d) => (d.source && d.source !== 'MANUAL' ? [labels[d.source]] : []))));
  if (p.days.some((d) => d.changed)) found.push('Changed by hand');
  return found.join(' · ') || 'Not assigned';
}

const originText = (day: Day) =>
  day.changed ? 'Changed by hand' : day.source && day.source !== 'MANUAL' ? `From the ${TARGET_LABEL[day.source].toLowerCase()} assignment` : 'Not assigned';

/**
 * The roster: everyone's shifts by day, week or month. Days from today can be selected, given a
 * shift, and saved together. `changes` goes up when an assignment changes.
 */
export default function ScheduleView({ companyId, changes }: { companyId: string | null; changes: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [calendar] = useCalendarMode();
  const today = todayText();

  // The span and date stay in the address, so a refresh shows the same days.
  const span: Span = SPANS.find(([key]) => key === params.get('span'))?.[0] ?? 'week';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? params.get('date')! : today;
  const condensed = params.get('condensed') === '1';
  const go = (next: Partial<{ span: Span; date: string; condensed: boolean }>) =>
    router.replace(`${LIST}?view=schedule&span=${next.span ?? span}&date=${next.date ?? date}${(next.condensed ?? condensed) ? '&condensed=1' : ''}`, { scroll: false });

  const month = monthRange(calendar, date);
  const from = span === 'day' ? date : span === 'week' ? weekStart(date) : month.start;
  const count = span === 'day' ? 1 : span === 'week' ? 7 : Math.round((Date.parse(month.end) - Date.parse(month.start)) / 86_400_000) + 1;
  const step = (direction: 1 | -1) =>
    go({ date: span === 'month' ? addDays(direction > 0 ? month.end : month.start, direction) : addDays(from, direction * count) });

  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [rotations, setRotations] = useState<Rotation[]>([]);
  const [search, setSearch] = useState('');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(0); // goes up after a change made here
  const [people, setPeople] = useState<Set<string>>(new Set()); // ticked rows
  const [cells, setCells] = useState<Set<string>>(new Set()); // selected days
  const [anchor, setAnchor] = useState<{ id: string; date: string } | null>(null);
  const [pending, setPending] = useState<Map<string, string[]>>(new Map()); // not yet saved; no shifts = day off
  const [adding, setAdding] = useState(false); // a chosen shift joins the day's others
  const [pattern, setPattern] = useState<Person[] | null>(null);
  const [onPage, setOnPage] = useState<Person[]>([]); // the people in view; bulk selection stops there

  useEffect(() => {
    setPeople(new Set());
    setCells(new Set());
    setPending(new Map());
    setAnchor(null);
    setPattern(null);
    setSchedule(null);
  }, [companyId]);

  useEffect(() => {
    if (!companyId) return;
    let current = true;
    Promise.all([apiClient.getShiftTemplates(companyId), apiClient.getShiftAssignments(companyId), apiClient.getRotations(companyId)])
      .then(([templates, rows, patterns]) => {
        if (!current) return;
        setShifts(templates.data);
        setAssignments(rows.data);
        setRotations(patterns.data);
      })
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load shifts')));
    return () => {
      current = false;
    };
  }, [companyId, changes, saved]);

  useEffect(() => {
    setError('');
    if (!companyId) return;
    let current = true;
    setLoading(true);
    apiClient
      .getSchedule(companyId, from, count)
      .then((res) => current && setSchedule(res.data))
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load the schedule')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [companyId, from, count, changes, saved]);

  // Closing the tab would lose changes that are not saved yet.
  useEffect(() => {
    if (!pending.size) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending.size]);

  const badges = useMemo(() => badgesFor(shifts), [shifts]);
  const badgeOf = (id: string, name: string): Badge => badges.get(id) ?? fallbackBadge(id, name);

  // The answer for the days now asked for; the previous span's is not drawn under new headings.
  const dates = schedule?.dates[0] === from && schedule.dates.length === count ? schedule.dates : [];
  const everyone = schedule?.employees ?? [];
  const missing = everyone.filter(unassigned).length;
  const term = search.trim().toLowerCase();
  const shown = everyone.filter((p) => (!term || p.name.toLowerCase().includes(term)) && (!onlyUnassigned || unassigned(p)));
  const chosen = shown.filter((p) => people.has(p.id));
  // Unsaved changes keep it open, or there would be no way to save them.
  const showBar = cells.size > 0 || chosen.length > 0 || pending.size > 0;

  const toggle = (keys: string[]) =>
    setCells((old) => {
      const next = new Set(old);
      const all = keys.every((k) => next.has(k));
      keys.forEach((k) => (all ? next.delete(k) : next.add(k)));
      return next;
    });

  /** A click toggles one day; with Shift it takes the block from the last day clicked. */
  const clickCell = (event: MouseEvent, id: string, day: string) => {
    const a = anchor && onPage.findIndex((p) => p.id === anchor.id);
    if (event.shiftKey && anchor && a !== null && a >= 0) {
      const b = onPage.findIndex((p) => p.id === id);
      const [first, last] = [anchor.date, day].sort();
      const block = onPage.slice(Math.min(a, b), Math.max(a, b) + 1);
      setCells((old) => new Set([...Array.from(old), ...block.flatMap((p) => dates.filter((d) => d >= first && d <= last && d >= today).map((d) => keyOf(p.id, d)))]));
    } else {
      toggle([keyOf(id, day)]);
      setAnchor({ id, date: day });
    }
  };

  /** Puts the shift on the selected days straight away. Nothing is stored until Save changes. */
  const apply = (shift: string) => {
    const next = new Map(pending);
    cells.forEach((k) => {
      if (shift === OFF) return next.set(k, []);
      if (!adding) return next.set(k, [shift]);
      const [id, day] = k.split('|');
      const has = next.get(k) ?? schedule?.employees.find((p) => p.id === id)?.days.find((d) => d.date === day)?.shifts.map((s) => s.template_id) ?? [];
      if (!has.includes(shift)) next.set(k, [...has, shift]);
    });
    if (next.size > MAX_CHANGES) return setError(`Save at most ${MAX_CHANGES} changed days at a time.`);
    setError('');
    setPending(next);
    setCells(new Set());
    setPeople(new Set());
  };

  const proceed = async () => {
    setSaving(true);
    setError('');
    try {
      await apiClient.setScheduleDays({
        company_id: companyId,
        cells: Array.from(pending, ([key, value]) => {
          const [employee_id, day] = key.split('|');
          return { employee_id, date: day, template_ids: value };
        }),
      });
      setPending(new Map());
      setSaved((n) => n + 1);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the changes'));
    }
    setSaving(false);
  };

  const options = [
    ...shifts.filter((s) => s.is_active).map((s) => ({ value: s.id, label: `${badges.get(s.id)?.code} · ${s.name} (${s.start_time}–${s.end_time})` })),
    { value: OFF, label: 'Holiday (day off)' },
  ];

  /** What a day holds: a coloured code in the month, with name and hours in the week and day. */
  const content = (day: Day, staged: string[] | undefined) => {
    const compact = span === 'month';
    const list = staged
      ? staged.flatMap((id) => {
          const s = shifts.find((x) => x.id === id);
          // A shift kept from the saved day may since have been deactivated or deleted.
          return s ? [{ ...s, template_id: s.id }] : day.shifts.filter((x) => x.template_id === id);
        }).sort((a, b) => a.start_time.localeCompare(b.start_time))
      : day.shifts;
    if (!list.length) return <span className="text-xs text-gray-500">{staged || day.off ? 'Off' : '—'}</span>;
    return (
      <span className="block space-y-0.5">
        {list.map((shift) => {
          const badge = badgeOf(shift.template_id, shift.name);
          if (condensed) {
            // Times only; a month column is narrow, so each one gets its own line there.
            const times = timesOf(shift);
            return (
              <span key={shift.template_id} style={badge.style} title={shift.name} className={`block rounded text-center font-semibold ${compact ? 'px-0.5 py-0.5 text-[10px] leading-tight' : 'px-2 py-0.5 text-xs'}`}>
                {compact ? times.split(/–|, /).map((t, i) => <span key={i} className="block">{t}</span>) : times}
              </span>
            );
          }
          return compact ? (
            <span key={shift.template_id} style={badge.style} className="block rounded px-1 py-1.5 text-xs font-bold">{badge.code}</span>
          ) : (
            <span key={shift.template_id} style={badge.style} className="block rounded px-2 py-1 text-left">
              <span className="block font-semibold">{shift.name}</span>
              <span className="block text-xs opacity-90">{timesOf(shift)}</span>
            </span>
          );
        })}
      </span>
    );
  };

  const cell = (p: Person, day: Day) => {
    const key = keyOf(p.id, day.date);
    const staged = pending.get(key);
    const title = [originText(day), day.holiday, staged && 'Not saved yet'].filter(Boolean).join('. ');
    const marks = (
      <>
        {day.holiday && (
          <span className="block text-[10px] font-semibold text-purple-700 leading-tight">{span === 'month' ? 'Hol' : day.holiday}</span>
        )}
        {content(day, staged)}
        {day.changed && !staged && <span className="block h-1 mt-0.5 rounded bg-amber-500" />}
      </>
    );
    if (day.date < today) return <div title={title} className="text-center opacity-60">{marks}</div>;
    const selected = cells.has(key);
    return (
      <button
        type="button"
        title={title}
        aria-pressed={selected}
        aria-label={`${p.name}, ${day.date}`}
        onClick={(e) => clickCell(e, p.id, day.date)}
        className={`w-full select-none rounded p-0.5 text-center ${selected ? 'ring-2 ring-indigo-600 bg-indigo-100' : staged ? 'outline-dashed outline-2 outline-amber-500' : 'hover:ring-2 hover:ring-indigo-300'}`}
      >
        {marks}
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employee"
          aria-label="Search employee"
          className="px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm w-64"
        />
        <div className="flex rounded-lg border border-gray-300 bg-white overflow-hidden">
          {SPANS.map(([key, title]) => (
            <button key={key} type="button" aria-pressed={span === key} onClick={() => go({ span: key })} className={`px-5 py-2.5 text-sm font-semibold ${span === key ? 'bg-indigo-100 text-indigo-800' : 'text-gray-900 hover:bg-gray-50'}`}>
              {title}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900">
          <input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={condensed} onChange={(e) => go({ condensed: e.target.checked })} />
          Condensed
        </label>
        {(missing > 0 || onlyUnassigned) && (
          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 text-sm font-medium text-amber-800">
            <input type="checkbox" checked={onlyUnassigned} onChange={(e) => setOnlyUnassigned(e.target.checked)} />
            Only the {missing} without a shift
          </label>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" aria-label={`Previous ${span}`} title={`Previous ${span}`} className={button} onClick={() => step(-1)}>←</button>
          {span === 'day' && <DatePicker value={date} onChange={(iso) => go({ date: iso || today })} className={`${button} w-52`} />}
          {span === 'week' && <WeekRangePicker value={from} onChange={(iso) => go({ date: iso })} className={`${button} w-80`} />}
          {span === 'month' && <MonthPicker value={from} onChange={(iso) => go({ date: iso })} />}
          <button type="button" aria-label={`Next ${span}`} title={`Next ${span}`} className={button} onClick={() => step(1)}>→</button>
          <button type="button" className={button} onClick={() => go({ date: today })}>Today</button>
        </div>
      </div>

      {error && <div role="alert" className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{error}</div>}

      {!!dates.length && !!schedule?.left_out?.length && (
        <div role="status" className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          <p className="font-semibold">
            {schedule.left_out.length === 1 ? '1 extra shift is' : `${schedule.left_out.length} extra shifts are`} left off because of an overlap or a gap under an hour.
          </p>
          <ul className="mt-1">
            {schedule.left_out.slice(0, 5).map((x) => (
              <li key={`${x.name}|${x.date}|${x.shift}`}>{x.name}: {x.shift} on {showDate(calendar, x.date)}</li>
            ))}
          </ul>
          {schedule.left_out.length > 5 && <p>and {schedule.left_out.length - 5} more.</p>}
        </div>
      )}

      {!!dates.length && !!schedule?.warnings?.length && (
        <div role="status" className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          <p className="font-semibold">
            {schedule.warnings.length === 1 ? '1 shift limit is' : `${schedule.warnings.length} shift limits are`} broken on these days.{' '}
            <Link href="/settings/time-attendance/policies?tab=shift" className="underline">Shift policy</Link>
          </p>
          <ul className="mt-1">
            {schedule.warnings.slice(0, 5).map((x) => (
              <li key={`${x.name}|${x.date}|${x.text}`}>{x.name}, {showDate(calendar, x.date)}: {x.text}</li>
            ))}
          </ul>
          {schedule.warnings.length > 5 && <p>and {schedule.warnings.length - 5} more.</p>}
        </div>
      )}

      <p className="text-sm text-gray-600">Click days to select them (Shift-click for a block, or click a date to select the column), choose their shift, then save.</p>

      <DataTable
        selection={{ picked: people, onChange: setPeople, label: (p) => `Select ${p.name}` }}
        rows={shown}
        rowKey={(p) => p.id}
        onPageRows={setOnPage}
        loading={!!companyId && loading && !dates.length}
        empty={!companyId ? 'Choose a company to see its schedule.' : everyone.length ? 'No employees match.' : 'This company has no active employees.'}
        columns={[
          {
            header: 'Employee',
            sortValue: (p) => p.name,
            headerClassName: 'sticky left-0 z-10 bg-gray-50',
            className: 'sticky left-0 z-10 bg-white whitespace-nowrap',
            cell: (p) => (
              <>
                <div className="font-semibold text-gray-900">{p.name}</div>
                <div className="text-xs text-gray-500">{originOf(p)}</div>
              </>
            ),
          },
          ...dates.map((d, i) => {
            const { weekday, day } = dayParts(calendar, d);
            const heading = (
              <>
                <span className="block text-sm text-gray-900">{day}</span>
                <span className="block uppercase">{weekday}</span>
              </>
            );
            return {
              header: d,
              title:
                d < today ? (
                  <span className="block text-center">{heading}</span>
                ) : (
                  <button type="button" title="Select this day for everyone on this page" className="block w-full hover:text-indigo-700" onClick={() => toggle(onPage.map((p) => keyOf(p.id, d)))}>
                    {heading}
                  </button>
                ),
              headerClassName: span === 'month' ? '!px-0.5' : 'whitespace-nowrap',
              className: span === 'month' ? '!px-0.5 min-w-[2.25rem]' : 'align-top whitespace-nowrap',
              cell: (p: Person) => cell(p, p.days[i]),
            };
          }),
        ]}
      />

      {companyId && <ShiftTable shifts={shifts} badges={badges} assignments={assignments} rotations={rotations} />}

      {/* Only while there is something to act on; fixed to the bottom of the window, beside the sidebar. */}
      {showBar && (
        <>
          {/* Keeps the end of the page from hiding behind the bar. */}
          <div aria-hidden className="h-24" />
          <div className="fixed bottom-0 left-[256px] right-0 z-30 flex flex-wrap items-center gap-2 px-8 py-3 border-t border-gray-200 bg-white/95 backdrop-blur shadow-[0_-6px_16px_-8px_rgba(0,0,0,0.12)]">
            {cells.size > 0 && (
              <>
                <span className="text-sm font-bold text-gray-900">{cells.size} {cells.size === 1 ? 'day' : 'days'} selected</span>
                <div className="flex rounded-lg border border-gray-300 overflow-hidden">
                  {[false, true].map((add) => (
                    <button key={String(add)} type="button" aria-pressed={adding === add} onClick={() => setAdding(add)} className={`px-3 py-2.5 text-sm font-semibold ${adding === add ? 'bg-indigo-100 text-indigo-800' : 'bg-white text-gray-900 hover:bg-gray-50'}`}>
                      {add ? 'Add' : 'Replace'}
                    </button>
                  ))}
                </div>
                <div className="w-80">
                  <SearchableSelect up ariaLabel="Shift for the selected days" placeholder="Choose a shift for them" className="w-full px-3 py-2.5 border border-indigo-600 rounded-lg text-sm" value="" onChange={apply} options={adding ? options.filter((o) => o.value !== OFF) : options} />
                </div>
              </>
            )}
            {(cells.size > 0 || chosen.length > 0) && (
              <button type="button" className={button} onClick={() => { setCells(new Set()); setPeople(new Set()); }}>Clear selection</button>
            )}
            {chosen.length > 0 && (
              <>
                <button type="button" className={button} onClick={() => toggle(chosen.flatMap((p) => dates.filter((d) => d >= today).map((d) => keyOf(p.id, d))))}>
                  Select their days
                </button>
                <button type="button" className={button} onClick={() => setPattern(chosen)}>
                  Change from a date onwards
                </button>
              </>
            )}
            {pending.size > 0 && (
              <div className="ml-auto flex items-center gap-2">
                <span className="text-sm font-semibold text-amber-700">{pending.size} {pending.size === 1 ? 'day' : 'days'} changed, not saved</span>
                <button type="button" className={button} disabled={saving} onClick={() => setPending(new Map())}>Discard</button>
                <button type="button" className={primary} disabled={saving} onClick={proceed}>
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {companyId && pattern && (
        <ChangeShiftDialog companyId={companyId} people={pattern} onClose={() => setPattern(null)} onSaved={() => { setSaved((n) => n + 1); setPeople(new Set()); }} />
      )}
    </div>
  );
}
