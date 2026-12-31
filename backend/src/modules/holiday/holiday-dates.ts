/** Holiday dates are calendar days: "YYYY-MM-DD" text, stored as UTC midnight. */
export const toDay = (date: Date) => date.toISOString().slice(0, 10);
export const fromDay = (day: string) => new Date(`${day}T00:00:00.000Z`);

export const isDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(fromDay(day).getTime()) && toDay(fromDay(day)) === day;

export interface Dated {
  start_date: Date;
  end_date: Date;
  repeats_yearly: boolean;
}

/** When a holiday falls in the given year, or null. A repeating one starts from its first year. */
export function occurrence(holiday: Dated, year: number): { start: string; end: string } | null {
  const start = toDay(holiday.start_date);
  const end = toDay(holiday.end_date);
  if (!holiday.repeats_yearly) {
    return start <= `${year}-12-31` && end >= `${year}-01-01` ? { start, end } : null;
  }
  if (year < holiday.start_date.getUTCFullYear()) return null;
  const day = `${year}${start.slice(4)}`;
  // 29 February does not exist in most years.
  return isDay(day) ? { start: day, end: day } : null;
}

export interface Person {
  id: string;
  department_id: string | null;
  work_location: string | null;
}

export interface Target {
  type: string;
  target_id: string;
}

/**
 * Whether a holiday with these targets applies to a person. Employees name their location in
 * work_location, so `locationNames` maps a location id to its name.
 */
export function appliesTo(targets: Target[], person: Person, locationNames: Map<string, string>): boolean {
  if (!targets.length) return true;
  const work = person.work_location?.trim().toLowerCase();
  return targets.some((t) => {
    if (t.type === 'employee') return t.target_id === person.id;
    if (t.type === 'department') return t.target_id === person.department_id;
    return !!work && (work === t.target_id.toLowerCase() || work === locationNames.get(t.target_id)?.trim().toLowerCase());
  });
}
