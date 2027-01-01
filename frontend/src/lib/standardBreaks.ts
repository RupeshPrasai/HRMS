/**
 * Ready-made break policies offered under Break policies, like the standard holidays. Only the
 * first follows from law: Nepal Labour Act 2017, section 28, gives half an hour's rest after five
 * hours of continuous work and counts it as working time. The others add common practice on top
 * of that rest, and HR should check them.
 */
import type { BreakRule } from './shifts';

export interface StandardBreakPolicy {
  name: string;
  about: string;
  rules: BreakRule[];
}

/** Placement is in hours from the start of the shift; lengths are in minutes. */
const rule = (
  name: string,
  paid: boolean,
  [from, to]: [number, number],
  [min, max]: [number, number],
  requiredAfter: number | null = null,
): BreakRule => ({
  name,
  paid,
  mandatory: requiredAfter !== null,
  after_from_minutes: from * 60,
  after_to_minutes: to * 60,
  min_minutes: min,
  max_minutes: max,
  required_after_minutes: requiredAfter === null ? null : requiredAfter * 60,
  auto_deduct: !paid,
});

const legalRest = (name = 'Rest break') => rule(name, true, [3, 5], [30, 30], 5);

export const STANDARD_BREAK_POLICIES: StandardBreakPolicy[] = [
  {
    name: 'Standard day (Labour Act)',
    about: 'Day shifts of about 8 hours. The legal minimum: one paid half hour.',
    rules: [legalRest()],
  },
  {
    name: 'Office day with tea',
    about: 'The paid half hour as lunch, plus a short paid tea break.',
    rules: [legalRest('Lunch'), rule('Tea', true, [5.5, 7], [10, 15])],
  },
  {
    name: 'Night shift',
    about: 'Overnight work of about 8 hours: the rest break and a tea break late in the night.',
    rules: [legalRest('Night meal'), rule('Tea', true, [5.5, 7], [10, 15])],
  },
  {
    name: 'Long shift (10 to 12 hours)',
    about: 'A second half hour once work passes 10 hours, with two tea breaks.',
    rules: [
      legalRest('First meal'),
      rule('Second meal', true, [8, 10], [30, 30], 10),
      rule('First tea', true, [2, 3], [10, 15]),
      rule('Second tea', true, [6, 8], [10, 15]),
    ],
  },
  {
    name: 'Split shift',
    about: 'The gap between the two parts is the main rest, so only an optional tea break.',
    rules: [rule('Tea', true, [2, 3], [10, 15])],
  },
  {
    name: 'Short shift (up to 5 hours)',
    about: 'Part-time and half days. No rest is required; an optional tea break.',
    rules: [rule('Tea', true, [2, 3], [10, 15])],
  },
];
