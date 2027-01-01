/**
 * Works out what each punch of a day was (arrival, break, departure) from its time against the
 * shift, so people may punch for breaks or not. Pure. Times are minutes from midnight of the day.
 */
import type { PlannedShift } from './attendance-status';

export interface Punch {
  id: string;
  at: number;
  direction: string;
}

export type Role = 'CHECK_IN' | 'BREAK_OUT' | 'BREAK_IN' | 'CHECK_OUT' | 'REPEAT';
export type Missing = 'CHECK_IN' | 'CHECK_OUT' | 'BREAK_OUT' | 'BREAK_IN' | 'PUNCH';

interface Break {
  from: number;
  to: number;
  paid: boolean;
  auto: boolean;
}

const DAY = 1440;
/** Two taps this close together are one. */
export const REPEAT = 3;
/** How close to a planned time a punch has to be to be read as that punch. */
const NEAR = 45;
/** How far from a planned break time away may be and still count as that break. */
const BREAK_REACH = 60;
/** Overstaying a break by less than this is not worth pointing out. */
const LONG_BREAK = 5;
/** How long after a time has passed before its punch counts as missing. */
const CHECKOUT_GRACE = 60;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const overlap = (a: number, b: number, c: number, d: number) => Math.max(0, Math.min(b, d) - Math.max(a, c));

/** The work windows; an end at or before its start is on the next day. */
export function windows(s: PlannedShift): [number, number][] {
  const start = toMinutes(s.start_time);
  let end = toMinutes(s.end_time);
  if (end <= start) end += DAY;
  const result: [number, number][] = [[start, end]];
  if (s.second_start_time && s.second_end_time) {
    let from = toMinutes(s.second_start_time);
    if (from < start) from += DAY;
    let to = toMinutes(s.second_end_time);
    while (to <= from) to += DAY;
    result.push([from, to]);
  }
  return result;
}

/** The shift's start, end, breaks and where its two halves meet. */
export function plan(shift: PlannedShift) {
  const w = windows(shift);
  const start = w[0][0];
  const end = w[w.length - 1][1];
  const breaks: Break[] = (shift.breaks ?? []).map((b) => ({
    from: start + b.after_minutes,
    to: start + b.after_minutes + b.length_minutes,
    paid: !!b.paid,
    auto: b.auto_deduct !== false,
  }));
  // The gap of a split shift is an unpaid break.
  if (w.length > 1) breaks.push({ from: w[0][1], to: w[1][0], paid: false, auto: true });

  // A half day ends or begins at the main break when one sits near the middle of the shift.
  const middle = (start + end) / 2;
  const off = (b: Break) => Math.abs((b.from + b.to) / 2 - middle);
  const main = breaks.filter((b) => !b.paid && off(b) <= 90).sort((a, b) => off(a) - off(b))[0];
  return { start, end, middle, breaks, firstHalfEnd: main?.from ?? middle, secondHalfStart: main?.to ?? middle };
}

export function readPunches(punches: Punch[], shift: PlannedShift | null | undefined, now: number) {
  const roles: Record<string, Role> = {};
  const missing: Missing[] = [];
  const list: Punch[] = [];
  for (const punch of [...punches].sort((a, b) => a.at - b.at)) {
    if (list.length && punch.at - list[list.length - 1].at < REPEAT) roles[punch.id] = 'REPEAT';
    else list.push(punch);
  }

  const p = shift ? plan(shift) : null;
  const count = list.length;
  const first = list[0];
  const final = list[count - 1];
  // Many devices report every punch as the same direction; it only means something when they differ.
  const keyed = list.some((x) => x.direction === 'IN') && list.some((x) => x.direction === 'OUT');

  /** Closer to a planned break than to the start or end of the shift. */
  const atBreak = (at: number, edge: number) =>
    !!p && p.breaks.some((b) => [b.from, b.to].some((t) => Math.abs(at - t) <= NEAR && Math.abs(at - t) < Math.abs(at - edge)));

  let half: 'FIRST' | 'SECOND' | null = null;
  if (p && count === 2 && !(keyed && first.direction === 'OUT')) {
    const near = (at: number, time: number, other: number) => Math.abs(at - time) <= NEAR && Math.abs(at - time) < Math.abs(at - other);
    // Leaving at the half point is only a half day once the shift is over; before that it is a break.
    if (now >= p.end && near(final.at, p.firstHalfEnd, p.end) && Math.abs(first.at - p.start) < Math.abs(first.at - p.secondHalfStart)) half = 'FIRST';
    else if (near(first.at, p.secondHalfStart, p.start) && Math.abs(final.at - p.end) < Math.abs(final.at - p.firstHalfEnd)) half = 'SECOND';
  }

  let arrival: Punch | null = first ?? null;
  let departure: Punch | null = count > 1 ? final : null;
  if (!half && count) {
    const onlyOut = count === 1 && (keyed ? false : !!p && now >= p.end && first.at > p.middle);
    if (onlyOut || (count === 1 && first.direction === 'OUT' && !!p && first.at > p.middle)) {
      arrival = null;
      departure = first;
    } else {
      if (keyed && first.direction === 'OUT') arrival = null;
      else if (p && count >= 3 && atBreak(first.at, p.start)) arrival = null;
      else if (p && count === 2 && atBreak(first.at, p.start) && atBreak(final.at, p.end)) arrival = null;

      if (departure && keyed && departure.direction === 'IN') departure = null;
      else if (departure && p && atBreak(departure.at, p.end) && (count >= 3 || now < p.end || !arrival)) departure = null;
    }
  }
  if (arrival) roles[arrival.id] = 'CHECK_IN';
  if (departure) roles[departure.id] = 'CHECK_OUT';

  // Whatever is in between is time away: out, then back in.
  const between = list.filter((x) => x !== arrival && x !== departure);
  const gaps: [number, number][] = [];
  let onBreak = false;
  for (let i = 0; i + 1 < between.length; i += 2) {
    roles[between[i].id] = 'BREAK_OUT';
    roles[between[i + 1].id] = 'BREAK_IN';
    gaps.push([between[i].at, between[i + 1].at]);
  }
  if (between.length % 2) {
    const lone = between[between.length - 1];
    const nearest = p?.breaks.slice().sort((a, b) => Math.min(Math.abs(lone.at - a.from), Math.abs(lone.at - a.to)) - Math.min(Math.abs(lone.at - b.from), Math.abs(lone.at - b.to)))[0];
    const returning = !!nearest && Math.abs(lone.at - nearest.to) < Math.abs(lone.at - nearest.from);
    roles[lone.id] = returning ? 'BREAK_IN' : 'BREAK_OUT';
    if (!p) missing.push('PUNCH');
    else if (returning) missing.push('BREAK_OUT');
    else if (!departure && now <= (nearest?.to ?? p.end) + NEAR) onBreak = true;
    else missing.push('BREAK_IN');
  }
  if (count && !arrival) missing.unshift('CHECK_IN');
  if (p && count && !departure && now > p.end + CHECKOUT_GRACE) missing.push('CHECK_OUT');

  // Time away is taken as punched; an unpaid break nobody punched for is taken as planned.
  const matched = new Map<Break, number>();
  let away = 0;
  for (const [from, to] of gaps) {
    const planned = p?.breaks.find((b) => overlap(from, to, b.from - BREAK_REACH, b.to + BREAK_REACH) > 0);
    if (planned) matched.set(planned, (matched.get(planned) ?? 0) + (to - from));
    else away += to - from;
  }
  let deducted = away;
  let longBreak = 0;
  for (const b of p?.breaks ?? []) {
    const taken = matched.get(b);
    const allowed = b.to - b.from;
    if (taken !== undefined) {
      deducted += b.paid ? Math.max(0, taken - allowed) : taken;
      if (taken - allowed > LONG_BREAK) longBreak += Math.floor(taken - allowed);
    } else if (!b.paid && b.auto && arrival && departure) {
      deducted += overlap(arrival.at, departure.at, b.from, b.to);
    }
  }

  return {
    arrival,
    departure,
    roles,
    missing,
    half_day: half,
    on_break: onBreak,
    long_break: longBreak,
    away: p ? Math.floor(away) : 0,
    break_minutes: gaps.length ? Math.floor(gaps.reduce((sum, [a, b]) => sum + b - a, 0)) : null,
    worked_minutes: arrival && departure ? Math.max(0, Math.floor(departure.at - arrival.at - deducted)) : null,
  };
}
