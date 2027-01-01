/** Adds daily attendance rows up into each employee's month. Pure, so it can be tested on its own. */

export interface MonthRow {
  employee: { id: string; code: string; name: string; department: string | null } | null;
  status: string | null;
  shift: { name: string } | null;
  day_off: boolean;
  holiday: string | null;
  leave: { portion: string } | null;
  first_in: string | null;
  last_out: string | null;
  worked_minutes: number | null;
  expected_minutes: number | null;
  flags: { late: number; left_early: number; early: number; stayed_late: number; long_break: number; away: number; on_break: boolean; missing: string[]; worked_on_leave: boolean; awaiting_data: boolean; clock: number };
  punches: unknown[];
}

const blank = () => ({
  scheduled: 0,
  present: 0,
  absent: 0,
  leave: 0,
  holidays: 0,
  days_off: 0,
  /** Came in without being rostered: a day off, a holiday or no shift. */
  unrostered_worked: 0,
  late_count: 0,
  late_minutes: 0,
  left_early_count: 0,
  left_early_minutes: 0,
  worked_minutes: 0,
  expected_minutes: 0,
  to_check: 0,
  /** Days that cannot be judged until a silent device sends. */
  awaiting: 0,
  overtime_daily: 0,
  overtime_weekly: 0,
  overtime_holiday: 0,
  overtime_day_off: 0,
});

type Extra = { daily: number; weekly: number; holiday: number; day_off: number };

const total = (o: Extra | undefined) => (o ? o.daily + o.weekly + o.holiday + o.day_off : 0);

export function summariseMonth(byDate: { date: string; rows: MonthRow[] }[], overtime = new Map<string, Map<string, Extra>>()) {
  const people = new Map<string, { employee: NonNullable<MonthRow['employee']>; totals: ReturnType<typeof blank>; days: object[] }>();

  for (const { date, rows } of byDate) {
    const today = new Map<string, MonthRow[]>();
    for (const row of rows) if (row.employee) today.set(row.employee.id, [...(today.get(row.employee.id) ?? []), row]);

    for (const [id, shifts] of today) {
      const person = people.get(id) ?? { employee: shifts[0].employee!, totals: blank(), days: [] };
      people.set(id, person);
      const t = person.totals;
      const rostered = shifts.filter((r) => r.shift);
      const first = shifts[0];

      if (rostered.length) {
        t.scheduled += 1;
        // A day of several shifts is shared between them; half a day of leave takes half of it.
        const onLeave = rostered.filter((r) => r.status === 'LEAVE').length / rostered.length;
        const half = first.leave && first.leave.portion !== 'FULL' ? 0.5 : 0;
        const leave = Math.max(onLeave, half);
        t.leave += leave;
        const expected = rostered.filter((r) => r.status !== 'LEAVE');
        if (expected.length) {
          const share = (status: string) => (expected.filter((r) => r.status === status).length / expected.length) * (1 - (half || onLeave));
          t.present += share('PRESENT');
          t.absent += share('ABSENT');
        }
      } else {
        if (first.day_off) first.holiday ? (t.holidays += 1) : (t.days_off += 1);
        if (shifts.some((r) => r.punches.length)) t.unrostered_worked += 1;
      }

      for (const r of shifts) {
        if (r.flags.late) (t.late_count += 1), (t.late_minutes += r.flags.late);
        if (r.flags.left_early) (t.left_early_count += 1), (t.left_early_minutes += r.flags.left_early);
        // A day with a missing punch has no hours until it is corrected.
        t.worked_minutes += r.worked_minutes ?? 0;
        // A shift not yet over cannot be short.
        const finished = r.status === 'ABSENT' || (r.status === 'PRESENT' && (r.worked_minutes !== null || r.flags.missing.length > 0));
        if (finished) t.expected_minutes += r.expected_minutes ?? 0;
        person.days.push({
          date,
          awaiting_data: r.flags.awaiting_data,
          clock: r.flags.clock,
          // The day's overtime is shown once, on its first shift.
          overtime: r === shifts[0] ? total(overtime.get(id)?.get(date)) : 0,
          shift: r.shift?.name ?? null,
          status: r.status,
          holiday: r.holiday,
          leave: r.leave?.portion ?? null,
          first_in: r.first_in,
          last_out: r.last_out,
          worked_minutes: r.worked_minutes,
          expected_minutes: r.expected_minutes,
          late: r.flags.late,
          left_early: r.flags.left_early,
          early: r.flags.early,
          stayed_late: r.flags.stayed_late,
          long_break: r.flags.long_break,
          away: r.flags.away,
          on_break: r.flags.on_break,
          missing: r.flags.missing,
          worked_on_leave: r.flags.worked_on_leave,
        });
      }
      if (shifts.some((r) => r.flags.missing.length || r.flags.worked_on_leave || r.flags.clock)) t.to_check += 1;
      if (shifts.some((r) => r.flags.awaiting_data)) t.awaiting += 1;
      const o = overtime.get(id)?.get(date);
      if (o) {
        t.overtime_daily += o.daily;
        t.overtime_weekly += o.weekly;
        t.overtime_holiday += o.holiday;
        t.overtime_day_off += o.day_off;
      }
    }
  }

  const round = (n: number) => Math.round(n * 100) / 100;
  return [...people.values()]
    .map((p) => ({ ...p.employee, ...p.totals, present: round(p.totals.present), absent: round(p.totals.absent), leave: round(p.totals.leave), days: p.days }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
