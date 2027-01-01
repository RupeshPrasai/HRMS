/** Which shift a person works on a date. Pure, so it can be tested without a database. */

export interface Rule {
  id: string;
  /** 1 = the main shift of a day; each extra shift assignment has its own higher number. Absent means 1. */
  slot?: number;
  target_type: 'COMPANY' | 'LOCATION' | 'DEPARTMENT' | 'EMPLOYEE';
  target_id: string | null;
  template_id: string | null;
  weekdays: number[];
  rotation_days: string[] | null;
  anchor_day: number;
  works_on_holidays: boolean;
  start_date: string; // YYYY-MM-DD
  end_date: string | null;
}

export interface Member {
  id: string;
  department_id: string | null;
  location_ids: string[];
}

const RANK = { EMPLOYEE: 3, DEPARTMENT: 2, LOCATION: 1, COMPANY: 0 };
const DAY_MS = 86_400_000;
const time = (day: string) => Date.parse(`${day}T00:00:00.000Z`);

export const addDays = (day: string, n: number) => new Date(time(day) + n * DAY_MS).toISOString().slice(0, 10);

export const matches = (rule: Rule, person: Member) => {
  if (rule.target_type === 'COMPANY') return true;
  if (rule.target_type === 'EMPLOYEE') return rule.target_id === person.id;
  if (rule.target_type === 'DEPARTMENT') return rule.target_id === person.department_id;
  return person.location_ids.includes(rule.target_id ?? '');
};

/** The template a rule gives on a date, or null for a day off. */
export function templateOn(rule: Rule, day: string): string | null {
  if (!rule.rotation_days) {
    return rule.weekdays.includes(new Date(time(day)).getUTCDay()) ? rule.template_id : null;
  }
  // Counted from the start date, so a cycle never restarts at a month or year end.
  const length = rule.rotation_days.length;
  const position = (Math.round((time(day) - time(rule.start_date)) / DAY_MS) + rule.anchor_day - 1) % length;
  return rule.rotation_days[(position + length) % length] || null;
}

/** The most specific rule in force (person, department, location, company); the newest wins a tie. */
export function ruleFor(rules: Rule[], person: Member, day: string): Rule | null {
  return (
    rules
      .filter((r) => r.start_date <= day && (!r.end_date || r.end_date >= day) && matches(r, person))
      .sort((a, b) => RANK[b.target_type] - RANK[a.target_type] || b.start_date.localeCompare(a.start_date))[0] ?? null
  );
}

/**
 * The shifts a person has on a date: the winning rule of each slot. One entry with no template
 * means a day off; none at all means nothing is assigned.
 */
export function dayShifts(rules: Rule[], person: Member, day: string, holiday: boolean) {
  const slots = [...new Set(rules.map((r) => r.slot ?? 1))].sort((a, b) => a - b);
  const picks = slots.flatMap((slot) => {
    const rule = ruleFor(rules.filter((r) => (r.slot ?? 1) === slot), person, day);
    return rule ? [{ slot, rule, template_id: shiftOn(rule, day, holiday) }] : [];
  });
  const working = picks.filter((p) => p.template_id);
  if (working.length) return working;
  return picks.length ? [{ ...picks[0], slot: 1 }] : [];
}

/** Like templateOn, but a holiday is a day off unless the rule says these people work it. */
export const shiftOn = (rule: Rule, day: string, holiday: boolean): string | null =>
  holiday && !rule.works_on_holidays ? null : templateOn(rule, day);
