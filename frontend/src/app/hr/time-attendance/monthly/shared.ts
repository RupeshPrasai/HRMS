import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { clockText } from '@/lib/attendance';
import { showDate, useCalendarMode } from '@/components/DatePicker';

export interface Day {
  date: string;
  shift: string | null;
  status: string | null;
  holiday: string | null;
  leave: 'FULL' | 'FIRST_HALF' | 'SECOND_HALF' | null;
  first_in: string | null;
  last_out: string | null;
  worked_minutes: number | null;
  expected_minutes: number | null;
  late: number;
  left_early: number;
  early: number;
  stayed_late: number;
  long_break: number;
  away: number;
  on_break: boolean;
  missing: string[];
  worked_on_leave: boolean;
  awaiting_data: boolean;
  /** How far the device clock was out, in minutes; 0 = fine or unknown. */
  clock: number;
  overtime: number;
}
export const STATUS: Record<string, string> = { AWAITING: 'Awaiting data', PRESENT: 'Present', ABSENT: 'Absent', NOT_IN: 'Not in yet', UPCOMING: 'Not started', OFF: 'Day off', HOLIDAY: 'Holiday', LEAVE: 'On leave', UNSCHEDULED: 'No shift' };
export const LEAVE = { FULL: 'Full day leave', FIRST_HALF: 'First half leave', SECOND_HALF: 'Second half leave' };
export const MISSING: Record<string, string> = { CHECK_IN: 'No check-in', CHECK_OUT: 'No check-out', BREAK_OUT: 'No break-out', BREAK_IN: 'No break-in', PUNCH: 'Missing a punch' };
export const hours = (m: number | null) => (m === null ? '—' : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`);
/** One colour for each thing a day can be, used by the calendar, the list and the key under them. */
export const STATUS_TONE: Record<string, { label: string; tone: string }> = {
  PRESENT: { label: 'Present', tone: 'border-green-600 bg-green-100' },
  ABSENT: { label: 'Absent', tone: 'border-red-600 bg-red-100' },
  LEAVE: { label: 'On leave', tone: 'border-blue-600 bg-blue-100' },
  HOLIDAY: { label: 'Holiday', tone: 'border-purple-600 bg-purple-100' },
  OFF: { label: 'Day off', tone: 'border-slate-500 bg-slate-200' },
  NOT_IN: { label: 'Not in yet', tone: 'border-cyan-600 bg-cyan-50' },
  UPCOMING: { label: 'Not started', tone: 'border-sky-300 bg-white' },
  UNSCHEDULED: { label: 'No shift', tone: 'border-gray-300 bg-white' },
  AWAITING: { label: 'Awaiting data', tone: 'border-sky-600 bg-sky-50' },
};
export const MARK = {
  late: { label: 'Late in', tone: 'bg-orange-200 text-orange-900' },
  leftEarly: { label: 'Early out', tone: 'bg-yellow-200 text-yellow-900' },
  missing: { label: 'Missing punch', tone: 'bg-red-600 text-white' },
  halfLeave: { label: 'Half-day leave', tone: 'bg-blue-200 text-blue-900' },
  workedOnLeave: { label: 'Worked on leave', tone: 'bg-indigo-600 text-white' },
  breaks: { label: 'Long break or away', tone: 'bg-pink-200 text-pink-900' },
  onBreak: { label: 'On break', tone: 'bg-sky-200 text-sky-900' },
  extra: { label: 'Came early or stayed late', tone: 'bg-teal-200 text-teal-900' },
  overtime: { label: 'Overtime', tone: 'bg-emerald-700 text-white' },
  clock: { label: 'Device clock wrong', tone: 'bg-fuchsia-700 text-white' },
  awaiting: { label: 'Punch may not have arrived', tone: 'bg-sky-700 text-white' },
};

/** What stands out about a shift, each with its colour. */
export const marks = (d: Day) => {
  const list: { text: string; tone: string }[] = [];
  const add = (kind: keyof typeof MARK, text: string) => list.push({ text, tone: MARK[kind].tone });
  if (d.overtime) add('overtime', `Overtime ${hours(d.overtime)}`);
  if (d.clock) add('clock', `Clock was ${clockText(d.clock * 60)}`);
  if (d.awaiting_data && d.status !== 'AWAITING') add('awaiting', 'Awaiting data');
  if (d.leave && d.leave !== 'FULL') add('halfLeave', LEAVE[d.leave]);
  if (d.late) add('late', `Late in ${d.late}m`);
  if (d.left_early) add('leftEarly', `Early out ${d.left_early}m`);
  for (const m of d.missing) add('missing', MISSING[m]);
  if (d.worked_on_leave) add('workedOnLeave', 'Worked on leave');
  if (d.long_break) add('breaks', `Long break +${d.long_break}m`);
  if (d.away) add('breaks', `Away ${d.away}m`);
  if (d.on_break) add('onBreak', 'On break');
  if (d.early) add('extra', `Came early ${d.early}m`);
  if (d.stayed_late) add('extra', `Stayed ${d.stayed_late}m`);
  return list;
};

export const notes = (d: Day) => [d.leave === 'FULL' && LEAVE.FULL, d.holiday && `Holiday: ${d.holiday}`, ...marks(d).map((m) => m.text)].filter(Boolean).join(', ');

export interface Person {
  id: string;
  code: string;
  name: string;
  department: string | null;
  scheduled: number;
  present: number;
  absent: number;
  leave: number;
  holidays: number;
  days_off: number;
  unrostered_worked: number;
  late_count: number;
  late_minutes: number;
  left_early_count: number;
  left_early_minutes: number;
  worked_minutes: number;
  expected_minutes: number;
  to_check: number;
  awaiting: number;
  overtime_daily: number;
  overtime_weekly: number;
  overtime_holiday: number;
  overtime_day_off: number;
  days: Day[];
}

export const button = 'px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50';
export const field = 'px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm';

/** Everyone's month between two dates. */
export function useMonth(companyId: string | null, start: string, end: string) {
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [noRules, setNoRules] = useState(false);

  useEffect(() => {
    setPeople([]);
    setError('');
    setNoRules(false);
    if (!companyId) return;
    let current = true;
    setLoading(true);
    apiClient
      .getAttendanceMonth(companyId, start, end)
      .then((res) => {
        if (!current) return;
        setPeople(res.data.employees);
        setNoRules(res.data.overtime_rules === false);
      })
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load the report')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [companyId, start, end]);

  return { people, loading, error, noRules };
}

/** The day-by-day CSV, headings first. */
export const overtimeTotal = (p: Person) => p.overtime_daily + p.overtime_weekly + p.overtime_holiday + p.overtime_day_off;

export const dayRows = (mode: ReturnType<typeof useCalendarMode>[0], people: Person[]) => [
  ['Code', 'Name', 'Date (AD)', 'Date', 'Shift', 'Status', 'Check-in', 'Check-out', 'Worked hours', 'Expected hours', 'Overtime hours', 'Notes'],
  ...people.flatMap((p) =>
    p.days.map((d) => [p.code, p.name, d.date, showDate(mode, d.date), d.shift ?? '', d.status ? STATUS[d.status] : '', d.first_in ?? '', d.last_out ?? '', d.worked_minutes === null ? '' : (d.worked_minutes / 60).toFixed(2), d.expected_minutes === null ? '' : (d.expected_minutes / 60).toFixed(2), (d.overtime / 60).toFixed(2), notes(d)]),
  ),
];
