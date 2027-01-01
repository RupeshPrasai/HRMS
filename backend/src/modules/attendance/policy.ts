/** The attendance rules and which version of them a date is judged by. Pure. */

export interface Policy {
  effective_from: Date;
  daily_basis: string;
  daily_after_minutes: number;
  weekly_after_minutes: number | null;
  week_starts_on: number;
  min_overtime_minutes: number;
  rounding_minutes: number;
  holiday_work: string;
  day_off_work: string;
  stale_minutes: number;
  offline_minutes: number;
  drift_minutes: number;
}

/** Devices are watched before anyone has saved a policy. Overtime is not counted until then. */
export const DEVICE_DEFAULTS = { stale_minutes: 15, offline_minutes: 1440, drift_minutes: 5 };

/** The version in force on a date (YYYY-MM-DD), if any had started. */
export function policyOn<T extends { effective_from: Date }>(versions: T[], date: string): T | null {
  let found: T | null = null;
  for (const v of versions) {
    if (v.effective_from.toISOString().slice(0, 10) <= date && (!found || v.effective_from > found.effective_from)) found = v;
  }
  return found;
}
