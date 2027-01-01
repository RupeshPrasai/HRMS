/**
 * Which part of each shift is still to be worked when half a day is leave. The day is halved by
 * working time, so unpaid breaks do not count towards either half. Pure.
 */
import type { PlannedShift } from './attendance-status';
import { plan } from './punch-reading';

export type Portion = 'FULL' | 'FIRST_HALF' | 'SECOND_HALF';
/** 'FULL' = none of the shift is to be worked; otherwise the hours that are. */
export type ShiftLeave = 'FULL' | { start: number; end: number } | undefined;

/** The stretches of a shift that count as work. */
export function workingTime(shift: PlannedShift) {
  const p = plan(shift);
  const result: [number, number][] = [];
  let from = p.start;
  for (const b of p.breaks.filter((x) => !x.paid).sort((a, b) => a.from - b.from)) {
    if (b.from > from) result.push([from, b.from]);
    from = Math.max(from, b.to);
  }
  if (p.end > from) result.push([from, p.end]);
  return result;
}

/** One answer per shift of the day, in the order given. */
export function leaveFor(shifts: PlannedShift[], portion: Portion | undefined): ShiftLeave[] {
  if (!portion) return shifts.map(() => undefined);
  if (portion === 'FULL') return shifts.map(() => 'FULL');
  const times = shifts.map(workingTime);
  const total = times.flat().reduce((sum, [a, b]) => sum + b - a, 0);

  // Where the first half's work ends, and where the second half's begins.
  let left = total / 2;
  let firstEnds = 0;
  let secondStarts: number | null = null;
  for (const [a, b] of times.flat()) {
    if (secondStarts !== null) break;
    if (left === 0) secondStarts = a;
    else if (b - a > left) {
      firstEnds = secondStarts = a + left;
    } else {
      left -= b - a;
      firstEnds = b;
    }
  }

  return shifts.map((shift) => {
    const { start, end } = plan(shift);
    if (portion === 'FIRST_HALF') {
      if (end <= secondStarts!) return 'FULL';
      return start >= secondStarts! ? undefined : { start: secondStarts!, end };
    }
    if (start >= firstEnds) return 'FULL';
    return end <= firstEnds ? undefined : { start, end: firstEnds };
  });
}
