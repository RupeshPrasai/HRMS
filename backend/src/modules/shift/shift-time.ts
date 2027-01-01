/** Shift arithmetic. Everything is minutes from midnight of the day the shift starts. */

export const MAX_SHIFT_MINUTES = 16 * 60; // placeholder until HR confirms (SH-01)

export type ShiftType = 'FIXED' | 'SPLIT' | 'FLEXIBLE';

export interface ShiftShape {
  type: ShiftType;
  start_time: string;
  end_time: string;
  second_start_time?: string | null;
  second_end_time?: string | null;
  min_work_minutes?: number | null;
}

export interface BreakLimits {
  id: string;
  name: string;
  paid: boolean;
  mandatory: boolean;
  after_from_minutes: number;
  after_to_minutes: number;
  min_minutes: number;
  max_minutes: number;
  required_after_minutes?: number | null;
}

export interface PlacedBreak {
  rule_id: string;
  after_minutes: number;
  length_minutes: number;
}

const DAY = 24 * 60;

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export const toTime = (minutes: number) => {
  const m = ((minutes % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** The planned work windows. An end at or before its start is on the next day. */
export function windowsOf(shift: ShiftShape): { start: number; end: number }[] {
  const start = toMinutes(shift.start_time);
  let end = toMinutes(shift.end_time);
  if (end <= start) end += DAY;
  const windows = [{ start, end }];
  if (shift.type === 'SPLIT' && shift.second_start_time && shift.second_end_time) {
    let from = toMinutes(shift.second_start_time);
    if (from < start) from += DAY;
    let to = toMinutes(shift.second_end_time);
    while (to <= from) to += DAY;
    windows.push({ start: from, end: to });
  }
  return windows;
}

const hours = (minutes: number) => `${Math.round((minutes / 60) * 100) / 100} h`;

/**
 * Totals and problems of one shift with its breaks. Errors stop a save; warnings do not.
 * `rules` are all the breaks of the chosen policy.
 */
export function checkShift(shift: ShiftShape, breaks: PlacedBreak[], rules: BreakLimits[]) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const windows = windowsOf(shift);
  const start = windows[0].start;
  const flexible = shift.type === 'FLEXIBLE';

  if (shift.start_time === shift.end_time) errors.push('Start and end cannot be the same time.');
  if (shift.type === 'SPLIT') {
    if (windows.length < 2) errors.push('A split shift needs a second start and end.');
    else if (windows[1].start < windows[0].end) errors.push('The second window must start after the first one ends.');
  }

  let span = windows.reduce((sum, w) => sum + (w.end - w.start), 0);
  if (flexible) {
    if (!shift.min_work_minutes) errors.push('A flexible shift needs its minimum hours.');
    else if (shift.min_work_minutes < span) errors.push('Minimum hours cannot be shorter than the core window.');
    else span = shift.min_work_minutes;
  }
  const length = flexible ? span : windows[windows.length - 1].end - start;
  if (length > MAX_SHIFT_MINUTES) errors.push(`A shift can be at most ${hours(MAX_SHIFT_MINUTES)}.`);

  // A flexible day has no fixed end, so its breaks only have to fit inside the minimum hours.
  const room = flexible ? [{ start, end: start + span }] : windows;
  let paid = 0;
  let unpaid = 0;
  const taken: { name: string; start: number; end: number }[] = [];
  const used = new Set<string>();

  for (const item of breaks) {
    const rule = rules.find((r) => r.id === item.rule_id);
    if (!rule) {
      errors.push('A break is not part of the chosen break policy.');
      continue;
    }
    used.add(rule.id);
    const from = start + item.after_minutes;
    const to = from + item.length_minutes;
    if (!room.some((w) => from >= w.start && to <= w.end)) errors.push(`${rule.name} does not fit inside the shift.`);
    const clash = taken.find((t) => from < t.end && to > t.start);
    if (clash) errors.push(`${rule.name} overlaps ${clash.name}.`);
    taken.push({ name: rule.name, start: from, end: to });

    const limits = rule.mandatory ? errors : warnings;
    if (item.after_minutes < rule.after_from_minutes || item.after_minutes > rule.after_to_minutes) {
      limits.push(`${rule.name} starts outside the time the policy allows.`);
    }
    if (item.length_minutes < rule.min_minutes || item.length_minutes > rule.max_minutes) {
      limits.push(`${rule.name} must be ${rule.min_minutes} to ${rule.max_minutes} minutes.`);
    }
    if (rule.paid) paid += item.length_minutes;
    else unpaid += item.length_minutes;
  }

  // A flexible minimum is already working time; elsewhere unpaid breaks come out of the span.
  const counted = flexible ? span : Math.max(span - unpaid, 0);
  for (const rule of rules) {
    if (rule.required_after_minutes != null && !used.has(rule.id) && counted > rule.required_after_minutes) {
      warnings.push(`${rule.name} is required after ${hours(rule.required_after_minutes)} of work.`);
    }
  }

  return {
    errors,
    warnings,
    overnight: windows[windows.length - 1].end > DAY,
    span_minutes: span,
    paid_break_minutes: paid,
    unpaid_break_minutes: unpaid,
    counted_minutes: counted,
  };
}
