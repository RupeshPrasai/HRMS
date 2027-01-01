'use client';

import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { addDays, todayText } from '@/lib/shifts';
import DataTable from '@/components/DataTable';
import { dayTitle, useCalendarMode, weekStart, WeekRangePicker } from '@/components/DatePicker';
import ChangeShiftDialog from './change-shift-dialog';
import { TARGET_LABEL, TargetType } from './shared';

const VIEW_DAYS = 7;

interface Day {
  date: string;
  holiday: string | null;
  off: boolean;
  source: TargetType | 'MANUAL' | null;
  changed: boolean;
  shift: { name: string; start_time: string; end_time: string; second_start_time: string | null; second_end_time: string | null } | null;
}
interface Person {
  id: string;
  name: string;
  days: Day[];
}
interface Schedule {
  dates: string[];
  employees: Person[];
}

/** Has neither a shift nor a day off on any day shown, so no assignment reaches them. */
const unassigned = (p: Person) => p.days.every((d) => !d.shift && !d.off);

const button = 'px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50';

/** Where a person's week comes from, so an override is never a surprise. */
function originOf(p: Person) {
  const labels: Record<TargetType, string> = { COMPANY: 'Company default', LOCATION: 'Location shift', DEPARTMENT: 'Department shift', EMPLOYEE: 'Own assignment' };
  const found = Array.from(new Set(p.days.flatMap((d) => (d.source && d.source !== 'MANUAL' ? [labels[d.source]] : []))));
  if (p.days.some((d) => d.changed)) found.push('Changed by hand');
  return found.join(' · ') || 'Not assigned';
}

const originText = (day: Day) =>
  day.changed ? 'Changed by hand' : day.source && day.source !== 'MANUAL' ? `From the ${TARGET_LABEL[day.source].toLowerCase()} assignment` : 'Not assigned';

/** A day's shift. Today and later can be clicked to change it. */
function cell(day: Day, name: string, change: () => void) {
  const s = day.shift;
  const content = (
    <>
      {day.holiday && <div className="text-xs font-semibold text-purple-700">{day.holiday}</div>}
      {s ? (
        <div className={`rounded px-2 py-1 ${day.changed ? 'bg-amber-100' : 'bg-blue-50'}`}>
          <div className="font-medium text-gray-900">{s.name}</div>
          <div className="text-xs text-gray-600">
            {s.start_time}–{s.end_time}
            {s.second_start_time && `, ${s.second_start_time}–${s.second_end_time}`}
          </div>
        </div>
      ) : (
        <span className={day.changed ? 'rounded bg-amber-100 px-2 py-1 text-gray-700' : 'text-gray-400'}>{day.off ? 'Off' : '—'}</span>
      )}
    </>
  );
  return day.date < todayText() ? (
    <div title={originText(day)}>{content}</div>
  ) : (
    <button type="button" onClick={change} title={`${originText(day)}. Click to change.`} aria-label={`Change ${name} on ${day.date}`} className="w-full text-left rounded hover:ring-2 hover:ring-indigo-300 p-0.5">
      {content}
    </button>
  );
}

/** One week of everyone's shifts. `changes` goes up when an assignment changes. */
export default function ScheduleView({ companyId, changes }: { companyId: string | null; changes: number }) {
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [from, setFrom] = useState(() => weekStart(todayText()));
  const [calendar] = useCalendarMode();
  const [search, setSearch] = useState('');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [changing, setChanging] = useState<{ people: Person[]; date: string } | null>(null);
  const [saved, setSaved] = useState(0); // goes up after a change made here

  useEffect(() => {
    setError('');
    if (!companyId) return setSchedule(null);
    let current = true;
    setLoading(true);
    apiClient
      .getSchedule(companyId, from, VIEW_DAYS)
      .then((res) => current && setSchedule(res.data))
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load the schedule')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [companyId, from, changes, saved]);

  useEffect(() => {
    setPicked(new Set());
    setChanging(null);
  }, [companyId]);

  const people = schedule?.employees ?? [];
  const missing = people.filter(unassigned).length;
  const term = search.trim().toLowerCase();
  const shown = people.filter((p) => (!term || p.name.toLowerCase().includes(term)) && (!onlyUnassigned || unassigned(p)));

  const chosen = shown.filter((p) => picked.has(p.id));
  const today = todayText();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employee"
          aria-label="Search employee"
          className="px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm w-72"
        />
        {(missing > 0 || onlyUnassigned) && (
          <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 text-sm font-medium text-amber-800">
            <input type="checkbox" checked={onlyUnassigned} onChange={(e) => setOnlyUnassigned(e.target.checked)} />
            Only the {missing} without a shift
          </label>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Previous week" title="Previous week" className={button} onClick={() => setFrom(addDays(from, -7))}>←</button>
          <WeekRangePicker value={from} onChange={setFrom} className={`${button} w-80`} />
          <button type="button" aria-label="Next week" title="Next week" className={button} onClick={() => setFrom(addDays(from, 7))}>→</button>
        </div>
      </div>

      {error && <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{error}</div>}

      <p className="text-sm text-gray-600">Click a day to change it, or tick several people and choose Change shift.</p>

      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-indigo-100">
          <p className="text-sm font-bold text-gray-900">
            {chosen.length} {chosen.length === 1 ? 'person' : 'people'} selected
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={button} onClick={() => setChanging({ people: chosen, date: from > today ? from : today })}>
              Change shift
            </button>
            <button type="button" className={button} onClick={() => setPicked(new Set())}>
              Deselect
            </button>
          </div>
        </div>
      )}

      <DataTable
        selection={{ picked, onChange: setPicked, label: (p) => `Select ${p.name}` }}
        rows={shown}
        rowKey={(p) => p.id}
        loading={loading && !schedule}
        empty={!companyId ? 'Choose a company to see its schedule.' : people.length ? 'No employees match.' : 'This company has no active employees.'}
        columns={[
          {
            header: 'Employee',
            sortValue: (p) => p.name,
            headerClassName: 'sticky left-0 bg-gray-50',
            className: 'sticky left-0 bg-white whitespace-nowrap',
            cell: (p) => (
              <>
                <div className="font-semibold text-gray-900">{p.name}</div>
                <div className="text-xs text-gray-500">{originOf(p)}</div>
              </>
            ),
          },
          ...(schedule?.dates ?? []).map((d, i) => ({
            header: dayTitle(calendar, d),
            headerClassName: 'whitespace-nowrap',
            className: 'align-top whitespace-nowrap',
            cell: (p: Person) => cell(p.days[i], p.name, () => setChanging({ people: [p], date: d })),
          })),
        ]}
      />

      {companyId && changing && (
        <ChangeShiftDialog
          companyId={companyId}
          people={changing.people}
          date={changing.date}
          onClose={() => setChanging(null)}
          onSaved={() => {
            setSaved((n) => n + 1);
            setPicked(new Set());
          }}
        />
      )}
    </div>
  );
}
