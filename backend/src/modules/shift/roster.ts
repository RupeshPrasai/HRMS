/**
 * Lays assignments out as dated shifts, any number a day, without letting an extra shift
 * overlap another. Pure, so it can be tested without a database.
 */
import { addDays, dayShifts, Member, Rule } from './schedule-rules';
import { ShiftShape, windowsOf } from './shift-time';

/** The least time between two shifts of one day. */
export const MIN_GAP = 60;

export interface Planned {
  person: string;
  date: string;
  slot: number;
  rule: Rule;
  template_id: string | null;
}

/** A row that stays whatever the assignments say now: today's, or one set by hand. */
export interface Kept {
  person: string;
  date: string;
  slot: number;
  changed: boolean;
  times: ShiftShape | null;
}

const span = (s: ShiftShape, day: number): [number, number] => {
  const w = windowsOf(s);
  return [day * 1440 + w[0].start, day * 1440 + w[w.length - 1].end];
};

/** Shifts of one day need an hour between them; those of neighbouring days must only not overlap. */
export function clashes(a: ShiftShape, b: ShiftShape, daysApart = 0) {
  const [aStart, aEnd] = span(a, 0);
  const [bStart, bEnd] = span(b, daysApart);
  const gap = daysApart ? 0 : MIN_GAP;
  return aStart < bEnd + gap && bStart < aEnd + gap;
}

export function planRoster(input: {
  rules: Rule[];
  people: Member[];
  days: string[];
  holiday: (dayIndex: number, person: string) => boolean;
  times: (templateId: string) => ShiftShape | undefined;
  kept?: Kept[];
}) {
  const { rules, people, days, holiday, times, kept = [] } = input;
  const rows: Planned[] = [];
  const dropped: Planned[] = [];
  const keptBy = new Map<string, Kept[]>();
  for (const k of kept) keptBy.set(`${k.person}|${k.date}`, [...(keptBy.get(`${k.person}|${k.date}`) ?? []), k]);

  for (const person of people) {
    const accepted = new Map<string, ShiftShape[]>();
    const accept = (date: string, shape: ShiftShape | null | undefined) => {
      if (shape) accepted.set(date, [...(accepted.get(date) ?? []), shape]);
    };
    for (const date of [addDays(days[0], -1), ...days]) for (const k of keptBy.get(`${person.id}|${date}`) ?? []) accept(date, k.times);

    const extras: Planned[] = [];
    days.forEach((date, i) => {
      const stays = keptBy.get(`${person.id}|${date}`) ?? [];
      // A day set by hand is left exactly as it is.
      if (stays.some((k) => k.changed)) return;
      for (const pick of dayShifts(rules, person, date, holiday(i, person.id))) {
        if (stays.some((k) => k.slot === pick.slot) || (!pick.template_id && stays.length)) continue;
        const row = { person: person.id, date, ...pick };
        if (row.slot > 1 && row.template_id) extras.push(row);
        else {
          rows.push(row);
          if (row.template_id) accept(date, times(row.template_id));
        }
      }
    });

    // The main shifts are placed first, so it is always the additional one that gives way.
    for (const row of extras) {
      const shape = times(row.template_id!);
      const clash =
        !!shape && [-1, 0, 1].some((apart) => (accepted.get(addDays(row.date, apart)) ?? []).some((other) => clashes(shape, other, apart)));
      if (clash) dropped.push(row);
      else {
        rows.push(row);
        accept(row.date, shape);
      }
    }
  }
  return { rows, dropped };
}
