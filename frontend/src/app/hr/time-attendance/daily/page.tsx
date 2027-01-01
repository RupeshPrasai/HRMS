'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import DatePicker from '@/components/DatePicker';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope, clockText } from '@/lib/attendance';
import DeviceWarnings from '@/components/DeviceWarnings';
import { appliesToText, Holiday } from '@/lib/holidays';
import { can, useAuthStore } from '@/stores/authStore';
import DataTable from '@/components/DataTable';
import PunchPanel, { Punch } from './punch-panel';
import LeaveSection, { Leave, PORTION } from './leave-section';


type Status = 'PRESENT' | 'ABSENT' | 'NOT_IN' | 'UPCOMING' | 'OFF' | 'HOLIDAY' | 'LEAVE' | 'UNSCHEDULED' | 'AWAITING';

const STATUS: Record<Status, [string, string]> = {
  PRESENT: ['Present', 'bg-teal-50 text-teal-800'],
  ABSENT: ['Absent', 'bg-red-100 text-red-800'],
  NOT_IN: ['Not in yet', 'bg-amber-100 text-amber-800'],
  UPCOMING: ['Not started', 'bg-gray-100 text-gray-700'],
  OFF: ['Day off', 'bg-gray-200 text-gray-700'],
  HOLIDAY: ['Holiday', 'bg-orange-100 text-orange-800'],
  LEAVE: ['On leave', 'bg-purple-100 text-purple-800'],
  UNSCHEDULED: ['No shift', 'bg-gray-100 text-gray-600'],
  AWAITING: ['Awaiting data', 'bg-sky-100 text-sky-800'],
};

type Missing = 'CHECK_IN' | 'CHECK_OUT' | 'BREAK_OUT' | 'BREAK_IN' | 'PUNCH';

const MISSING: Record<Missing, string> = { CHECK_IN: 'No check-in', CHECK_OUT: 'No check-out', BREAK_OUT: 'No break-out', BREAK_IN: 'No break-in', PUNCH: 'Missing a punch' };

interface Row {
  key: string;
  device_pin: string | null;
  shift_number: number;
  shift_count: number;
  shift_slot: number | null;
  has_breaks: boolean;
  leave: Leave | null;
  without_leave: { status: Status; late: number; left_early: number } | null;
  status: Status | null;
  flags: {
    late: number;
    left_early: number;
    early: number;
    stayed_late: number;
    on_break: boolean;
    long_break: number;
    away: number;
    missing: Missing[];
    worked_on_leave: boolean;
    awaiting_data: boolean;
    clock: number;
  };
  break_minutes: number | null;
  shift: { name: string; start_time: string; end_time: string; second_start_time: string | null; second_end_time: string | null } | null;
  day_off: boolean;
  worked_minutes: number | null;
  expected_minutes: number | null;
  employee: { id: string; code: string; name: string; department: string | null } | null;
  first_in: string | null;
  last_out: string | null;
  punches: Punch[];
  holiday: string | null;
}

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date());
const clock = (t: string | null) => (t ? t.slice(0, 5) : '—');
const hours = (m: number | null) => (m === null ? '—' : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} m`);
const TABS = [
  ['all', 'All', () => true],
  ['present', 'Present', (r: Row) => r.status === 'PRESENT'],
  ['late', 'Late', (r: Row) => r.flags.late > 0],
  ['missing', 'Absent or not in', (r: Row) => r.status === 'ABSENT' || r.status === 'NOT_IN'],
  ['check', 'Check punches', (r: Row) => r.flags.missing.length > 0 || r.flags.clock !== 0],
  ['off', 'Off, holiday or leave', (r: Row) => r.status === 'OFF' || r.status === 'HOLIDAY' || r.status === 'LEAVE'],
] as const;
const chip = 'inline-block rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap';
const mins = (m: number) => (m < 60 ? `${m} min` : hours(m));

/** The status and what was unusual about it. */
function badges(r: Row) {
  if (!r.status) return <span className="text-gray-400">—</span>;
  const notes: [string, string][] = [];
  if (r.leave && r.leave.portion !== 'FULL') notes.push([`${PORTION[r.leave.portion]} leave`, 'bg-purple-100 text-purple-800']);
  if (r.flags.worked_on_leave) notes.push(['Worked on leave', 'bg-red-100 text-red-800']);
  if (r.flags.clock) notes.push([`Clock was ${clockText(r.flags.clock * 60)}`, 'bg-red-100 text-red-800']);
  if (r.flags.awaiting_data && r.status !== 'AWAITING') notes.push(['Awaiting data', 'bg-sky-100 text-sky-800']);
  if (r.flags.on_break) notes.push(['On break', 'bg-sky-100 text-sky-800']);
  for (const m of r.flags.missing) notes.push([MISSING[m], 'bg-red-100 text-red-800']);
  if (r.flags.long_break) notes.push([`Long break +${mins(r.flags.long_break)}`, 'bg-amber-100 text-amber-800']);
  if (r.flags.away) notes.push([`Away ${mins(r.flags.away)}`, 'bg-amber-100 text-amber-800']);
  if (r.flags.late) notes.push([`Late ${mins(r.flags.late)}`, 'bg-amber-100 text-amber-800']);
  if (r.flags.left_early) notes.push([`Left early ${mins(r.flags.left_early)}`, 'bg-amber-100 text-amber-800']);
  if (r.flags.early) notes.push([`Early ${mins(r.flags.early)}`, 'bg-sky-100 text-sky-800']);
  if (r.flags.stayed_late) notes.push([`Stayed ${mins(r.flags.stayed_late)}`, 'bg-sky-100 text-sky-800']);
  return (
    <span className="flex flex-wrap gap-1">
      {[STATUS[r.status], ...notes].map(([text, colour]) => (
        <span key={text} className={`${chip} ${colour}`}>{text}</span>
      ))}
    </span>
  );
}


export default function DailyAttendancePage() {
  const { companyId } = useAttendanceScope();
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('all');
  const [search, setSearch] = useState('');

  const load = useCallback(
    (quiet = false) => {
      if (!companyId || !date) return setRows([]);
      if (!quiet) setLoading(true);
      apiClient
        .getAttendanceDay(companyId, date)
        .then((res) => {
          setRows(res.data);
          setError('');
        })
        .catch((err) => setError(getErrorMessage(err, 'Failed to load attendance')))
        .finally(() => setLoading(false));
    },
    [companyId, date],
  );

  // New punches appear without reloading the page.
  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 15_000);
    return () => clearInterval(timer);
  }, [load]);

  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const canSeeHolidays = can(useAuthStore((state) => state.user), 'HOLIDAYS:READ');
  useEffect(() => {
    setHolidays([]);
    if (!companyId || !date || !canSeeHolidays) return;
    let current = true;
    apiClient
      .getHolidays(companyId, Number(date.slice(0, 4)))
      .then((res) => current && setHolidays((res.data as Holiday[]).filter((h) => h.start_date <= date && date <= h.end_date)))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [companyId, date, canSeeHolidays]);

  const person = rows.find((r) => r.key === selected);
  const unmatched = rows.filter((r) => !r.employee).length;
  const inTab = TABS.find(([key]) => key === tab)![2];
  const term = search.trim().toLowerCase();
  const shown = rows.filter((r) => inTab(r) && (!term || `${r.employee?.name ?? ''} ${r.employee?.code ?? ''} ${r.device_pin ?? ''}`.toLowerCase().includes(term)));
  // Without a PIN they cannot be matched to a punch, so they would always look absent.
  const noPin = new Set(rows.filter((r) => r.shift && !r.device_pin).map((r) => r.employee!.id)).size;

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Daily attendance</h1>
          <p className="text-gray-600 mt-1">Punches compared with each person's shift for the day. Refreshes every 15 seconds.</p>
        </div>
        {/* Not a <label>: it would pass clicks inside the calendar on to the field button. */}
        <div className="flex items-center gap-3 text-sm font-medium text-gray-700">
          Date
          {/* Clearing the field goes back to today: this page always shows one day. */}
          <DatePicker value={date} onChange={(iso) => setDate(iso || today())} className="w-72 px-3 py-2 border border-gray-300 rounded-md bg-white text-sm font-normal text-gray-900" />
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 text-sm">{error}</div>}
      <DeviceWarnings companyId={companyId} />
      {holidays.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 text-orange-900 rounded-md px-4 py-3 text-sm">
          Holiday: {holidays.map((h) => `${h.name} (${appliesToText(h.targets)})`).join(' · ')}
        </div>
      )}
      {unmatched > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {unmatched} device PIN{unmatched > 1 ? 's are' : ' is'} not matched to an employee.{' '}
          <Link href="/settings/time-attendance/employees" className="font-semibold underline">Assign PINs</Link>
        </div>
      )}

      {noPin > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {noPin} {noPin === 1 ? 'person has' : 'people have'} a shift but no device PIN, so they cannot be seen arriving.{' '}
          <Link href="/settings/time-attendance/employees" className="font-semibold underline">Assign PINs</Link>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-gray-200">
        <div className="flex flex-wrap gap-1">
          {TABS.map(([key, title, matches]) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={`px-4 py-3 text-sm font-semibold border-b-2 ${tab === key ? 'border-indigo-700 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
              {title} <span className="font-normal">{rows.filter(matches).length}</span>
            </button>
          ))}
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, code or PIN" aria-label="Search attendance" className="mb-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-sm w-64" />
      </div>

      <div className="flex gap-6 items-start">
        <div className="flex-1 min-w-0">
          <DataTable
            rows={companyId ? shown : []}
            rowKey={(r) => r.key}
            loading={!!companyId && loading}
            empty={!companyId ? 'Choose a company in the top bar.' : rows.length ? 'No one matches.' : 'No punches or shifts on this date.'}
            onRowClick={(r) => setSelected(r.key)}
            rowClassName={(r) => (selected === r.key ? 'bg-indigo-50' : '')}
            columns={[
              {
                header: 'Employee',
                sortValue: (r) => r.employee?.name ?? `PIN ${r.device_pin}`,
                cell: (r) =>
                  r.employee ? (
                    <>
                      <div className="font-semibold text-gray-900">{r.employee.name}</div>
                      <div className="text-xs text-gray-500">{r.employee.code} · {r.device_pin ? `PIN ${r.device_pin}` : 'No PIN'}</div>
                      {r.shift_count > 1 && <div className="text-xs font-semibold text-indigo-700">Shift {r.shift_number} of {r.shift_count}</div>}
                      {r.holiday && <div className="text-xs font-semibold text-orange-700">Holiday: {r.holiday}</div>}
                    </>
                  ) : (
                    <div className="font-semibold text-amber-700">PIN {r.device_pin} · not matched</div>
                  ),
              },
              { header: 'Department', sortValue: (r) => r.employee?.department ?? '', cell: (r) => r.employee?.department ?? '—' },
              {
                header: 'Shift',
                sortValue: (r) => r.shift?.name ?? '',
                cell: (r) =>
                  r.shift ? (
                    <>
                      <div className="text-gray-900">{r.shift.name}</div>
                      <div className="text-xs text-gray-500">
                        {r.shift.start_time}–{r.shift.end_time}
                        {r.shift.second_start_time && `, ${r.shift.second_start_time}–${r.shift.second_end_time}`}
                      </div>
                    </>
                  ) : (
                    <span className="text-gray-400">{r.day_off ? 'Off' : '—'}</span>
                  ),
              },
              { header: 'Check-in', sortValue: (r) => r.first_in ?? '', cell: (r) => clock(r.first_in) },
              { header: 'Check-out', sortValue: (r) => r.last_out ?? '', cell: (r) => clock(r.last_out) },
              { header: 'Break', sortValue: (r) => String(r.break_minutes ?? ''), cell: (r) => (r.break_minutes === null ? '—' : mins(r.break_minutes)) },
              {
                header: 'Worked',
                sortValue: (r) => String(r.worked_minutes ?? ''),
                className: 'whitespace-nowrap',
                cell: (r) => (
                  <>
                    {hours(r.worked_minutes)}
                    {r.expected_minutes !== null && <div className="text-xs text-gray-500">of {hours(r.expected_minutes)}</div>}
                  </>
                ),
              },
              { header: 'Status', sortValue: (r) => (r.status ? STATUS[r.status][0] : ''), cell: badges },
            ]}
          />
        </div>

        {person && (
          <aside className="w-80 shrink-0 bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex justify-between items-start mb-3">
              <h2 className="font-bold text-gray-900">{person.employee?.name ?? `PIN ${person.device_pin}`}</h2>
              <button onClick={() => setSelected(null)} aria-label="Close" className="text-gray-500 hover:text-gray-900">✕</button>
            </div>
            {person.employee && (
              <LeaveSection
                key={person.key}
                companyId={companyId!}
                employeeId={person.employee.id}
                date={date}
                leave={person.leave}
                usual={
                  person.without_leave &&
                  [STATUS[person.without_leave.status][0], person.without_leave.late > 0 && `late ${mins(person.without_leave.late)}`, person.without_leave.left_early > 0 && `left early ${mins(person.without_leave.left_early)}`]
                    .filter(Boolean)
                    .join(', ')
                }
                onChanged={() => load(true)}
              />
            )}
            {/* Keyed so a half-filled form never carries over to another person. */}
            <PunchPanel key={person.key} companyId={companyId!} employeeId={person.employee?.id ?? null} date={date} punches={person.punches} slot={person.shift_slot} hasBreaks={person.has_breaks} missing={person.flags.missing} onChanged={() => load(true)} />
          </aside>
        )}
      </div>
    </div>
  );
}
