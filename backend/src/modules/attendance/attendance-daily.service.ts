import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { cached } from '@/common/cache/cache';
import { HolidayService } from '../holiday/holiday.service';
import { DEFAULT_TIMEZONE, utcToLocal } from './local-day';
import { leaveFor, Portion } from './leave-day';
import { evaluate, PlannedShift, assignPunches, punchWindows } from './attendance-status';

export interface DayPunch {
  id: string;
  time: string;
  direction: string;
  device: string | null;
  source: string;
  /** Seconds from midnight of the day asked for, so a night shift's punches order correctly. */
  at?: number;
  role?: string;
  /** Why a manual punch was added, and by whom. */
  added_by?: string | null;
  reason?: string | null;
  /** Set when HR has left this punch out. */
  ignored?: { by: string | null; reason: string | null } | null;
  /** What HR said it was, and every correction made to it. */
  set_role?: string | null;
  history?: { action: string; detail: string | null; reason: string | null; changed_by: string; created_at: Date }[];
}

@Injectable()
export class AttendanceDailyService {
  constructor(
    private prisma: PrismaService,
    private holidays: HolidayService,
  ) {}

  /**
   * One row per person who punched or was rostered on the date, comparing the two. Times are as
   * the device's clock shows them.
   */
  async day(companyId: string, date: string) {
    const middle = Date.parse(`${date}T12:00:00Z`);
    if (!companyId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(middle)) {
      throw new BadRequestException('companyId and date (YYYY-MM-DD) are required');
    }
    const { punches, enrolled } = await cached('daily-punches', { companyId, date }, ['punches', 'devices', 'enrollments', 'people', 'org'], () =>
      this.load(companyId, date, middle),
    );

    // The roster is read every time: it changes by the hour, and "not in yet" depends on the clock.
    const midnight = Date.parse(`${date}T00:00:00Z`);
    const dayMs = 86_400_000;
    const roster = await this.prisma.scheduledShift.findMany({
      where: { company_id: companyId, date: { gte: new Date(midnight - dayMs), lte: new Date(midnight + dayMs) } },
      include: {
        employee: {
          select: {
            id: true,
            employee_id: true,
            first_name: true,
            last_name: true,
            department_id: true,
            work_location: true,
            employment_status: true,
            is_active: true,
            department: { select: { name: true } },
          },
        },
      },
    });

    type Employee = (typeof roster)[number]['employee'];
    type Rostered = PlannedShift & { name: string; slot: number };
    const shifts = new Map<string, Rostered[]>(); // empty list = a day off
    const people = new Map<string, { employee: Employee | null; pin: string | null }>();
    for (const row of roster) {
      const offset = Math.round((row.date.getTime() - midnight) / dayMs);
      const key = `${row.employee_id}|${offset}`;
      const day = shifts.get(key) ?? [];
      if (row.template_id) day.push(row as unknown as Rostered);
      shifts.set(key, day.sort((a, b) => a.start_time.localeCompare(b.start_time)));
      const working = row.employee.is_active && ['ACTIVE', 'ON_LEAVE'].includes(row.employee.employment_status);
      if (offset === 0 && working) people.set(row.employee_id, { employee: row.employee, pin: enrolled[row.employee_id] ?? null });
    }

    // Each punch goes to one of this day's shifts, decided person by person.
    const byPerson = new Map<string, typeof punches>();
    for (const punch of punches) {
      const key = punch.employee?.id ?? `pin:${punch.pin}`;
      byPerson.set(key, [...(byPerson.get(key) ?? []), punch]);
    }
    const mine = new Map<string, DayPunch[]>(); // by person and shift
    for (const [key, own] of byPerson) {
      const id = own[0].employee?.id;
      const of = (offset: number) => (id ? (shifts.get(`${id}|${offset}`) ?? []) : []);
      // Ignored punches play no part, but are still listed with the shift they fall in.
      // One tied to another day's shift is that day's business.
      const here = own.filter((p) => !p.for_date || p.for_date === date);
      const tied = (p: (typeof own)[number]) => {
        if (!p.for_date) return undefined;
        const index = p.for_slot ? of(0).findIndex((s) => s.slot === p.for_slot) : 0;
        return index < 0 ? undefined : index;
      };
      const used = here.filter((p) => !p.ignored);
      const assigned = assignPunches(of(-1), of(0), of(1), used.map((p) => ({ id: p.id, at: p.at / 60, direction: p.direction, shift: tied(p) })));
      const windows = punchWindows(of(-1), of(0), of(1));
      const indexes = here.map((p) =>
        p.ignored ? (tied(p) ?? windows.findIndex((w) => p.at / 60 >= w.from && p.at / 60 < w.to)) : assigned[used.indexOf(p)],
      );
      here.forEach((punch, n) => {
        const index = indexes[n];
        if (index < 0) return;
        const { employee, pin, for_date, for_slot, ...dayPunch } = punch;
        mine.set(`${key}|${index}`, [...(mine.get(`${key}|${index}`) ?? []), dayPunch]);
        people.set(key, { employee: people.get(key)?.employee ?? (employee as Employee | null), pin });
      });
    }

    const leaves = new Map(
      (await this.prisma.attendanceLeave.findMany({ where: { company_id: companyId, date: new Date(midnight), removed_at: null } })).map((l) => [l.employee_id, l]),
    );

    const holidayFor = await this.holidays.forDay(
      companyId,
      date,
      [...people.values()].flatMap((p) => (p.employee ? [p.employee] : [])),
    );
    const local = utcToLocal(new Date(), DEFAULT_TIMEZONE);
    const now = (Date.parse(`${local.date}T${local.time}Z`) - midnight) / 60_000;

    return [...people.entries()]
      .flatMap(([key, p]) => {
        const day = p.employee ? shifts.get(`${p.employee.id}|0`) : undefined;
        return Array.from({ length: Math.max(1, day?.length ?? 0) }, (_, index) => ({ key, p, day, index }));
      })
      .map(({ key, p, day, index }) => {
        const own = mine.get(`${key}|${index}`) ?? [];
        const counted = own.filter((x) => !x.ignored);
        const holiday = (p.employee && holidayFor.get(p.employee.id)) ?? null;
        // undefined = nothing rostered, null = a day off.
        const shift = day && (day[index] ?? null);
        const leave = (p.employee && leaves.get(p.employee.id)) || null;
        const covered = leave ? leaveFor(day?.length ? day : [], leave.portion as Portion)[index] : undefined;
        const input = {
          shift,
          holiday: !!holiday,
          onLeave: p.employee?.employment_status === 'ON_LEAVE',
          punches: counted.map((x) => ({ id: x.id, at: x.at! / 60, direction: x.direction, role: x.set_role })),
          now,
        };
        const { arrival, departure, roles, ...result } = evaluate({
          ...input,
          // Nothing rostered: a full day of leave still shows as leave.
          leave: covered ?? (leave?.portion === 'FULL' && !day?.length ? 'FULL' : undefined),
        });
        // What the punches alone would have said, so the change leave made can be seen.
        const usual = leave ? evaluate(input) : null;
        const timeOf = (id: string | null) => own.find((x) => x.id === id)?.time ?? null;
        return {
          key: `${key}|${index}`,
          shift_number: index + 1,
          shift_count: Math.max(1, day?.length ?? 0),
          device_pin: p.pin,
          holiday,
          employee: p.employee && {
            id: p.employee.id,
            code: p.employee.employee_id,
            name: `${p.employee.first_name} ${p.employee.last_name}`,
            department: p.employee.department?.name ?? null,
          },
          shift_slot: shift?.slot ?? null,
          has_breaks: !!shift && (!!shift.second_start_time || !!shift.breaks?.length),
          shift: shift
            ? { name: shift.name, start_time: shift.start_time, end_time: shift.end_time, second_start_time: shift.second_start_time, second_end_time: shift.second_end_time }
            : null,
          day_off: shift === null,
          leave: leave && { id: leave.id, portion: leave.portion, leave_type: leave.leave_type, reason: leave.reason, created_by: leave.created_by },
          without_leave: usual && { status: usual.status, late: usual.flags.late, left_early: usual.flags.left_early },
          first_in: timeOf(arrival),
          last_out: timeOf(departure),
          ...result,
          // A PIN that matches nobody has no shift to be judged against.
          status: p.employee ? result.status : null,
          punches: own.map((x) => ({ ...x, role: roles[x.id] })),
        };
      })
      .sort((a, b) => (a.employee?.name ?? '~' + a.device_pin).localeCompare(b.employee?.name ?? '~' + b.device_pin));
  }

  /** The punches around the date, and everyone's device PIN. */
  private async load(companyId: string, date: string, middle: number) {
    // Wide enough for every timezone and for a night shift that ends the next morning.
    const [rows, enrollments] = await Promise.all([
      this.prisma.attendancePunch.findMany({
        where: { company_id: companyId, punched_at: { gte: new Date(middle - 36 * 3600_000), lte: new Date(middle + 36 * 3600_000) } },
        orderBy: { punched_at: 'asc' },
        include: {
          changes: { orderBy: { created_at: 'asc' } },
          device: { select: { name: true, timezone: true } },
          employee: {
            select: {
              id: true,
              employee_id: true,
              first_name: true,
              last_name: true,
              department_id: true,
              work_location: true,
              employment_status: true,
              department: { select: { name: true } },
            },
          },
        },
      }),
      this.prisma.attendanceEnrollment.findMany({
        where: { company_id: companyId, OR: [{ end_date: null }, { end_date: { gte: new Date(`${date}T00:00:00Z`) } }] },
        select: { employee_id: true, device_pin: true },
      }),
    ]);

    const midnight = Date.parse(`${date}T00:00:00Z`);
    const punches = rows.map((punch) => {
      const local = utcToLocal(punch.punched_at, punch.device?.timezone ?? DEFAULT_TIMEZONE);
      return {
        id: punch.id,
        time: local.time,
        at: (Date.parse(`${local.date}T${local.time}Z`) - midnight) / 1000,
        direction: punch.direction,
        device: punch.device?.name ?? null,
        source: punch.source,
        added_by: punch.added_by,
        set_role: punch.role,
        for_date: punch.for_date,
        for_slot: punch.for_slot,
        history: punch.changes.map(({ action, detail, reason, changed_by, created_at }) => ({ action, detail, reason, changed_by, created_at })),
        reason: punch.reason,
        ignored: punch.ignored_at ? { by: punch.ignored_by, reason: punch.ignored_reason } : null,
        employee: punch.employee,
        pin: punch.device_pin,
      };
    });
    return { punches, enrolled: Object.fromEntries(enrollments.map((e) => [e.employee_id, e.device_pin])) as Record<string, string> };
  }
}
