/**
 * Works out what each punch of a day was (arrival, break, departure) from its time against the
 * shift, so people may punch for breaks or not. Pure. Times are minutes from midnight of the day.
 */
import type { PlannedShift } from './attendance-status';

export interface Punch {
  id: string;
  at: number;
  direction: string;
  /** What HR said it was; taken as fact. */
  role?: string | null;
  /** The shift of the day it was tied to, counting from 0. */
  shift?: number;
}

export type Role = 'CHECK_IN' | 'BREAK_OUT' | 'BREAK_IN' | 'CHECK_OUT' | 'REPEAT' | 'EXTRA';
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

/** The shift's start, end and breaks. */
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

  return { start, end, middle: (start + end) / 2, breaks };
}

/** `hours` narrows the shift to the part still to be worked, when the rest is leave. */
export function readPunches(punches: Punch[], shift: PlannedShift | null | undefined, now: number, hours?: { start: number; end: number }) {
  const roles: Record<string, Role> = {};
  const missing: Missing[] = [];
  const list: Punch[] = [];
  for (const punch of [...punches].sort((a, b) => a.at - b.at)) {
    const last = list[list.length - 1];
    if (!last || punch.at - last.at >= REPEAT || (punch.role && last.role)) list.push(punch);
    else if (punch.role) {
      // Of two taps, the one HR has named is kept.
      roles[last.id] = 'REPEAT';
      list[list.length - 1] = punch;
    } else roles[punch.id] = 'REPEAT';
  }

  const p = shift ? { ...plan(shift), ...(hours && { ...hours, middle: (hours.start + hours.end) / 2 }) } : null;
  const count = list.length;
  const first = list[0];
  const final = list[count - 1];
  // Many devices report every punch as the same direction; it only means something when they differ.
  const keyed = list.some((x) => x.direction === 'IN') && list.some((x) => x.direction === 'OUT');

  /** Closer to a planned break than to the start or end of the shift. */
  const atBreak = (at: number, edge: number) =>
    !!p && p.breaks.some((b) => [b.from, b.to].some((t) => Math.abs(at - t) <= NEAR && Math.abs(at - t) < Math.abs(at - edge)));

  let arrival: Punch | null = first ?? null;
  let departure: Punch | null = count > 1 ? final : null;
  if (count) {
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
  // What HR has named overrides what the times suggest.
  const namedIn = list.find((x) => x.role === 'CHECK_IN');
  const namedOut = [...list].reverse().find((x) => x.role === 'CHECK_OUT');
  if (namedIn) arrival = namedIn;
  else if (arrival?.role) arrival = null;
  if (namedOut) departure = namedOut;
  else if (departure?.role) departure = null;
  if (departure && departure === arrival) departure = null;

  if (arrival) roles[arrival.id] = 'CHECK_IN';
  if (departure) roles[departure.id] = 'CHECK_OUT';

  // Whatever is in between is time away: out, then back in.
  const between = list.filter((x) => x !== arrival && x !== departure);
  const gaps: [number, number][] = [];
  let onBreak = false;
  const nearestBreak = (at: number) => {
    const off = (b: Break) => Math.min(Math.abs(at - b.from), Math.abs(at - b.to));
    return p?.breaks.slice().sort((a, b) => off(a) - off(b))[0];
  };
  const isReturn = (at: number) => {
    const b = nearestBreak(at);
    return !!b && Math.abs(at - b.to) < Math.abs(at - b.from);
  };
  /** An "out" with no "in" after it: still away, or a punch is missing. */
  const stillOut = (at: number) => {
    if (!departure && p && now <= (nearestBreak(at)?.to ?? p.end) + NEAR) onBreak = true;
    else missing.push('BREAK_IN');
  };
  if (between.some((x) => x.role)) {
    // Some are named, so pair each "out" with the next "in" instead of going by position.
    let out: Punch | null = null;
    for (const x of between) {
      const back = x.role ? x.role === 'BREAK_IN' : !!out || isReturn(x.at);
      roles[x.id] = back ? 'BREAK_IN' : 'BREAK_OUT';
      if (!back) {
        if (out) missing.push('BREAK_IN');
        out = x;
      } else if (out) {
        gaps.push([out.at, x.at]);
        out = null;
      } else missing.push('BREAK_OUT');
    }
    if (out) stillOut(out.at);
  } else {
    for (let i = 0; i + 1 < between.length; i += 2) {
      roles[between[i].id] = 'BREAK_OUT';
      roles[between[i + 1].id] = 'BREAK_IN';
      gaps.push([between[i].at, between[i + 1].at]);
    }
    if (between.length % 2) {
      const lone = between[between.length - 1];
      // A shift with no breaks expects nothing in between, so an odd punch there is just not used.
      if (p && !p.breaks.length) roles[lone.id] = 'EXTRA';
      else {
        const returning = isReturn(lone.at);
        roles[lone.id] = returning ? 'BREAK_IN' : 'BREAK_OUT';
        if (!p) missing.push('PUNCH');
        else if (returning) missing.push('BREAK_OUT');
        else stillOut(lone.at);
      }
    }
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
    on_break: onBreak,
    long_break: longBreak,
    away: p ? Math.floor(away) : 0,
    break_minutes: gaps.length ? Math.floor(gaps.reduce((sum, [a, b]) => sum + b - a, 0)) : null,
    worked_minutes: arrival && departure ? Math.max(0, Math.floor(departure.at - arrival.at - deducted)) : null,
  };
}
