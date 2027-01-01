/**
 * Compares one person's punches with their rostered shift. Pure, so it can be tested without a
 * database. Every time is in minutes from midnight of the day asked for: below 0 is the day
 * before, 1440 and above the day after.
 */

import { plan, Punch, readPunches, REPEAT } from './punch-reading';

export interface PlannedShift {
  start_time: string;
  end_time: string;
  second_start_time?: string | null;
  second_end_time?: string | null;
  counted_minutes: number;
  breaks?: { paid?: boolean; auto_deduct?: boolean; after_minutes: number; length_minutes: number }[] | null;
  early_start_minutes?: number | null;
  late_after_minutes?: number | null;
  left_early_minutes?: number | null;
  stayed_late_minutes?: number | null;
}

export type Status = 'PRESENT' | 'ABSENT' | 'NOT_IN' | 'UPCOMING' | 'OFF' | 'HOLIDAY' | 'LEAVE' | 'UNSCHEDULED';

const DAY = 1440;
/** How far outside a night shift a punch still counts as part of it. */
const BEFORE_NIGHT = 4 * 60;
const AFTER_NIGHT = 6 * 60;

const span = (s: PlannedShift) => plan(s);

/**
 * Which punches belong to this day. Normally the calendar day. A night shift takes its punches
 * from the next morning, and the day after it does not count them again.
 */
export function punchWindow(previous: PlannedShift | null, current: PlannedShift | null, next: PlannedShift | null) {
  /** Where one day's shift stops and the following one's begins, halfway between them. */
  const boundary = (earlier: PlannedShift | null, later: PlannedShift | null) => {
    if (!earlier || span(earlier).end <= DAY) return 0;
    const end = span(earlier).end - DAY;
    return later ? Math.min(end + AFTER_NIGHT, (end + span(later).start) / 2) : end + AFTER_NIGHT;
  };
  let from = boundary(previous, current);
  if (current && span(current).end > DAY) from = Math.max(from, span(current).start - BEFORE_NIGHT);
  return { from, to: DAY + boundary(current, next) };
}

/** One window per shift of the day, divided halfway between one shift and the next. */
export function punchWindows(previous: PlannedShift[], current: PlannedShift[], next: PlannedShift[]) {
  const last = [...previous].sort((a, b) => span(b).end - span(a).end)[0] ?? null;
  const first = next[0] ?? null;
  if (!current.length) return [punchWindow(last, null, first)];
  const between = (i: number) => (span(current[i]).end + span(current[i + 1]).start) / 2;
  return current.map((shift, i) => ({
    from: i === 0 ? punchWindow(last, shift, null).from : between(i - 1),
    to: i === current.length - 1 ? punchWindow(null, shift, first).to : between(i),
  }));
}

/** Shifts closer than this share a changeover: two punches there are a check-out and a check-in. */
const CLOSE_SHIFTS = 120;

/**
 * Which of the day's shifts each punch belongs to (-1 = another day). Halfway between two shifts
 * divides them, except that an earlier shift still missing its check-out has first claim on a
 * punch made at the changeover. `punches` must be in time order.
 */
export function assignPunches(previous: PlannedShift[], current: PlannedShift[], next: PlannedShift[], punches: Punch[]) {
  const windows = punchWindows(previous, current, next);
  const result = punches.map((p) => windows.findIndex((w) => p.at >= w.from && p.at < w.to));

  for (let i = 0; i + 1 < current.length; i++) {
    const end = span(current[i]).end;
    const start = span(current[i + 1]).start;
    const changeover = punches.flatMap((p, n) => (p.at >= end && p.at <= start ? [n] : []));
    if (!changeover.length) continue;

    const before = punches.filter((p, n) => result[n] === i && p.at < end);
    const read = readPunches(before, current[i], Number.MAX_SAFE_INTEGER);
    if (!read.arrival || read.departure) continue; // not open: the halfway point stands

    // A double tap counts once.
    const first = punches[changeover[0]].at;
    const out = changeover.filter((n) => punches[n].at - first < REPEAT);
    const rest = changeover.slice(out.length);
    if (rest.length && start - end <= CLOSE_SHIFTS) {
      out.forEach((n) => (result[n] = i));
      rest.forEach((n) => (result[n] = i + 1));
    } else {
      // Nearest of the two times; a tie closes the open shift.
      for (const n of changeover) result[n] = punches[n].at - end <= start - punches[n].at ? i : i + 1;
    }
  }
  return result;
}

interface Input {
  /** null = a day off; undefined = nothing rostered. */
  shift: PlannedShift | null | undefined;
  holiday: boolean;
  onLeave: boolean;
  punches: Punch[];
  now: number;
}

export function evaluate({ shift, holiday, onLeave, punches, now }: Input) {
  const read = readPunches(punches, shift, now);
  const flags = {
    late: 0,
    left_early: 0,
    early: 0,
    stayed_late: 0,
    half_day: read.half_day,
    on_break: read.on_break,
    long_break: read.long_break,
    away: read.away,
    missing: read.missing,
  };
  const result = {
    status: 'UNSCHEDULED' as Status,
    flags,
    worked_minutes: read.worked_minutes,
    break_minutes: read.break_minutes,
    expected_minutes: shift ? Math.round(shift.counted_minutes / (read.half_day ? 2 : 1)) : null,
    arrival: read.arrival?.id ?? null,
    departure: read.departure?.id ?? null,
    roles: read.roles,
  };
  const came = punches.length > 0;

  if (!shift) {
    if (came) result.status = 'PRESENT';
    else if (shift === null) result.status = holiday ? 'HOLIDAY' : 'OFF';
    return result;
  }

  const p = plan(shift);
  const { start, end } = p;
  if (!came) {
    if (onLeave) result.status = 'LEAVE';
    else if (now < start + (shift.late_after_minutes ?? 0)) result.status = 'UPCOMING';
    else result.status = now < end ? 'NOT_IN' : 'ABSENT';
    return result;
  }

  result.status = 'PRESENT';
  // A half day is measured against its own half. Whole minutes: 09:00:40 is still 09:00.
  const from = read.half_day === 'SECOND' ? p.secondHalfStart : start;
  const until = read.half_day === 'FIRST' ? p.firstHalfEnd : end;
  if (read.arrival) {
    const after = Math.floor(read.arrival.at - from);
    if (after > (shift.late_after_minutes ?? 0)) flags.late = after;
    if (shift.early_start_minutes != null && -after > shift.early_start_minutes) flags.early = -after;
  }
  // Judged only once the shift is over, so a punch going out to lunch is not an early departure.
  if (read.departure && now >= end) {
    const before = Math.floor(until - read.departure.at);
    if (before > (shift.left_early_minutes ?? 0)) flags.left_early = before;
    if (shift.stayed_late_minutes != null && -before > shift.stayed_late_minutes) flags.stayed_late = -before;
  }
  return result;
}
