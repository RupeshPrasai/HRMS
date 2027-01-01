import { Policy, policyOn } from './policy';

/**
 * Overtime in minutes, worked out from one person's days. Daily is counted first, so weekly only
 * takes hours that were not already overtime. Holiday and day-off work have their own counts.
 */

export interface OvertimeDay {
  date: string;
  /** All the day's shifts together. */
  worked: number;
  /** null = nothing rostered. */
  expected: number | null;
  holiday: boolean;
  day_off: boolean;
}

export interface Overtime {
  daily: number;
  weekly: number;
  holiday: number;
  day_off: number;
}

const DAY_MS = 86_400_000;

/** The first day of the week holding the date. */
export function weekStartOf(date: string, startsOn: number) {
  const at = Date.parse(`${date}T00:00:00Z`);
  const back = (new Date(at).getUTCDay() - startsOn + 7) % 7;
  return new Date(at - back * DAY_MS).toISOString().slice(0, 10);
}

const roundDown = (minutes: number, step: number) => Math.floor(Math.max(0, minutes) / Math.max(1, step)) * Math.max(1, step);

/** `days` must be in date order, and start early enough to hold the whole of the first week. */
export function overtime(days: OvertimeDay[], versions: Policy[]) {
  const result = new Map<string, Overtime>();
  const weeks = new Map<string, { regular: number; counted: number }>();

  for (const day of days) {
    const out = { daily: 0, weekly: 0, holiday: 0, day_off: 0 };
    result.set(day.date, out);
    const rules = policyOn(versions, day.date);
    if (!rules || day.worked <= 0) continue;
    const grant = (minutes: number) => {
      const rounded = roundDown(minutes, rules.rounding_minutes);
      return rounded >= rules.min_overtime_minutes ? rounded : 0;
    };

    if (day.holiday && rules.holiday_work === 'OVERTIME') {
      out.holiday = grant(day.worked);
      continue;
    }
    if (day.day_off && rules.day_off_work === 'OVERTIME') {
      out.day_off = grant(day.worked);
      continue;
    }
    if (rules.daily_basis === 'DAILY_HOURS') out.daily = grant(day.worked - rules.daily_after_minutes);
    else if (rules.daily_basis === 'BEYOND_SHIFT' && day.expected !== null) out.daily = grant(day.worked - day.expected);

    const key = weekStartOf(day.date, rules.week_starts_on);
    const week = weeks.get(key) ?? { regular: 0, counted: 0 };
    weeks.set(key, week);
    week.regular += day.worked - out.daily;
    if (rules.weekly_after_minutes !== null) {
      const total = roundDown(week.regular - rules.weekly_after_minutes, rules.rounding_minutes);
      out.weekly = Math.max(0, total - week.counted);
      week.counted += out.weekly;
    }
  }
  return result;
}
