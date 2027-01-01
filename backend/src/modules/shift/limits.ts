/** The shift limits of the policy, checked against one person's rostered shifts. Pure. */
import { weekStartOf } from '../attendance/overtime';
import { policyOn } from '../attendance/policy';
import { addDays } from './schedule-rules';
import { ShiftShape, windowsOf } from './shift-time';

export interface Limits {
  effective_from: Date;
  week_starts_on: number;
  max_shift_minutes: number | null;
  min_rest_minutes: number | null;
  max_week_minutes: number | null;
  max_consecutive_days: number | null;
  limit_action: string;
}

export interface Worked {
  date: string;
  shape: ShiftShape;
  /** Planned working time, unpaid breaks left out. */
  minutes: number;
}

export interface Breach {
  date: string;
  kind: 'SHIFT_LENGTH' | 'REST' | 'WEEK' | 'DAYS';
  text: string;
  blocks: boolean;
}

/** How far back a run of days or a week can reach. */
export const LOOKBACK_DAYS = 35;

export const hasLimits = (l: Limits) => [l.max_shift_minutes, l.min_rest_minutes, l.max_week_minutes, l.max_consecutive_days].some((v) => v !== null);

const hours = (m: number) => `${Math.round((m / 60) * 100) / 100} h`;

export function breaches(shifts: Worked[], versions: Limits[]) {
  const found: Breach[] = [];
  const days = new Map<string, Worked[]>();
  for (const s of shifts) days.set(s.date, [...(days.get(s.date) ?? []), s]);
  const weeks = new Map<string, number>();
  let run = 0;
  let previous: { date: string; end: number } | null = null;

  for (const date of [...days.keys()].sort()) {
    const own = days.get(date)!;
    const spans = own.map((s) => {
      const w = windowsOf(s.shape);
      return { start: w[0].start, end: w[w.length - 1].end };
    });
    const start = Math.min(...spans.map((x) => x.start));
    const end = Math.max(...spans.map((x) => x.end));
    const nextDay = !!previous && addDays(previous.date, 1) === date;
    run = nextDay ? run + 1 : 1;

    const limits = policyOn(versions, date);
    const add = (kind: Breach['kind'], text: string) => found.push({ date, kind, text, blocks: limits!.limit_action === 'BLOCK' });
    if (limits) {
      const longest = Math.max(...spans.map((x) => x.end - x.start));
      if (limits.max_shift_minutes !== null && longest > limits.max_shift_minutes) {
        add('SHIFT_LENGTH', `a shift of ${hours(longest)}, over the ${hours(limits.max_shift_minutes)} limit`);
      }
      // Gaps within a day are between shifts of that day, not rest.
      const rest = nextDay ? 1440 + start - previous!.end : null;
      if (limits.min_rest_minutes !== null && rest !== null && rest < limits.min_rest_minutes) {
        add('REST', `${hours(Math.max(0, rest))} of rest since the day before, under ${hours(limits.min_rest_minutes)}`);
      }
      if (limits.max_consecutive_days !== null && run > limits.max_consecutive_days) {
        add('DAYS', `day ${run} in a row, over ${limits.max_consecutive_days}`);
      }
      const week = weekStartOf(date, limits.week_starts_on);
      const total = (weeks.get(week) ?? 0) + own.reduce((sum, s) => sum + s.minutes, 0);
      weeks.set(week, total);
      if (limits.max_week_minutes !== null && total > limits.max_week_minutes) {
        add('WEEK', `${hours(total)} planned that week, over ${hours(limits.max_week_minutes)}`);
      }
    }
    previous = { date, end };
  }
  return found;
}

/** What `after` breaks that `before` did not, among the limits set to refuse. */
export function newlyBlocked(before: Worked[], after: Worked[], versions: Limits[]) {
  const had = new Set(breaches(before, versions).map((b) => `${b.date}|${b.kind}`));
  return breaches(after, versions).find((b) => b.blocks && !had.has(`${b.date}|${b.kind}`));
}
