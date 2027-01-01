import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { cached } from '@/common/cache/cache';
import { HolidayService } from '../holiday/holiday.service';
import { DEFAULT_TIMEZONE, utcToLocal } from './local-day';
import { leaveFor, Portion } from './leave-day';
import { evaluate, PlannedShift, assignPunches, punchWindows } from './attendance-status';
import { summariseMonth } from './month-summary';
import { healthOf } from './device-health';
import { overtime, weekStartOf } from './overtime';
import { DEVICE_DEFAULTS, policyOn } from './policy';
import { plan } from './punch-reading';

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
  /** How far the device clock was out, in seconds, where that could be told. */
  clock_offset?: number | null;
  /** Set when HR has left this punch out. */
  ignored?: { by: string | null; reason: string | null } | null;
  /** What HR said it was, and every correction made to it. */
  set_role?: string | null;
  history?: { action: string; detail: string | null; reason: string | null; changed_by: string; created_at: Date }[];
}

const DAY_MS = 86_400_000;
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

type Service = AttendanceDailyService;
type DayData = Awaited<ReturnType<Service['load']>> & {
  roster: Awaited<ReturnType<Service['roster']>>;
  leaves: Awaited<ReturnType<Service['leaves']>>;
  policies: Awaited<ReturnType<Service['policies']>>;
  devices: Awaited<ReturnType<Service['devices']>>;
  /** Holiday name by employee, for the date being read. */
  holidays: Map<string, string | null>;
};

/** Everyone whose holidays matter. */
function peopleIn(punches: { employee: any }[], roster: { employee: any }[]) {
  return [...new Map([...punches, ...roster].flatMap((x) => (x.employee ? [[x.employee.id, x.employee] as const] : []))).values()];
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
    if (!companyId || !isDate(date)) throw new BadRequestException('companyId and date (YYYY-MM-DD) are required');
    const raw = await cached('daily-punches', { companyId, date }, ['punches', 'devices', 'enrollments', 'people', 'org'], () =>
      this.load(companyId, date, date),
    );
    // The roster is read every time: it changes by the hour, and "not in yet" depends on the clock.
    const [roster, leaves, policies, devices] = await Promise.all([this.roster(companyId, date, date), this.leaves(companyId, date, date), this.policies(companyId), this.devices(companyId)]);
    const holidays = await this.holidays.forDay(companyId, date, peopleIn(raw.punches, roster));
    return this.rows(date, { ...raw, roster, leaves, holidays, policies, devices });
  }

  /** Each employee's month: the daily rows of every date up to today, added up. */
  async month(companyId: string, from: string, to: string) {
    const days = isDate(from) && isDate(to) ? (Date.parse(to) - Date.parse(from)) / DAY_MS + 1 : 0;
    if (!companyId || !(days >= 1 && days <= 35)) throw new BadRequestException('companyId, from and to (at most 35 days) are required');
    const today = utcToLocal(new Date(), DEFAULT_TIMEZONE).date;
    const datesFrom = (start: string) => {
      const count = Math.max(0, (Date.parse(to < today ? to : today) - Date.parse(start)) / DAY_MS + 1);
      return Array.from({ length: count }, (_, i) => new Date(Date.parse(start) + i * DAY_MS).toISOString().slice(0, 10));
    };
    if (!datesFrom(from).length) return { dates: [], employees: [] };

    const [policies, devices] = await Promise.all([this.policies(companyId), this.devices(companyId)]);
    // Weekly overtime needs the whole of the first week, so days before the range are read too.
    const rules = policyOn(policies, from) ?? policies[0];
    const start = rules ? weekStartOf(from, rules.week_starts_on) : from;
    const dates = datesFrom(start);
    const last = dates[dates.length - 1];
    const [raw, roster, leaves] = await Promise.all([this.load(companyId, start, last), this.roster(companyId, start, last), this.leaves(companyId, start, last)]);
    const holidays = await this.holidays.forDays(companyId, dates, peopleIn(raw.punches, roster));
    const byDate = dates.map((date, i) => ({
      date,
      // Someone who has since left still worked, or missed, the days they were rostered for.
      rows: this.rows(date, { ...raw, roster, leaves, policies, devices, holidays: holidays[i] }, true),
    }));

    const extra = new Map<string, ReturnType<typeof overtime>>();
    const ids = new Set(byDate.flatMap((d) => d.rows.flatMap((r) => (r.employee ? [r.employee.id] : []))));
    for (const id of ids) {
      const days = byDate.flatMap(({ date, rows }) => {
        // Punching on a day of leave is for HR to look at, not overtime.
        const own = rows.filter((r) => r.employee?.id === id && r.status !== 'LEAVE');
        if (!own.length) return [];
        const rostered = own.filter((r) => r.shift);
        return [{
          date,
          worked: own.reduce((sum, r) => sum + (r.worked_minutes ?? 0), 0),
          expected: rostered.length ? rostered.reduce((sum, r) => sum + (r.expected_minutes ?? 0), 0) : null,
          holiday: own.some((r) => !!r.holiday),
          day_off: own.some((r) => r.day_off),
        }];
      });
      extra.set(id, overtime(days, policies));
    }

    const asked = byDate.filter((d) => d.date >= from);
    return { dates: asked.map((d) => d.date), employees: summariseMonth(asked, extra), overtime_rules: policies.length > 0 };
  }

  policies(companyId: string) {
    return this.prisma.attendancePolicy.findMany({ where: { company_id: companyId }, orderBy: { effective_from: 'desc' } });
  }

  /** Read every time: whether a device is silent changes by the minute. */
  devices(companyId: string) {
    return this.prisma.attendanceDevice.findMany({
      where: { company_id: companyId, is_active: true },
      select: { is_active: true, last_connected_at: true, location: { select: { id: true, name: true } } },
    });
  }

  roster(companyId: string, from: string, to: string) {
    return this.prisma.scheduledShift.findMany({
      where: { company_id: companyId, date: { gte: new Date(Date.parse(from) - DAY_MS), lte: new Date(Date.parse(to) + DAY_MS) } },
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
  }

  leaves(companyId: string, from: string, to: string) {
    return this.prisma.attendanceLeave.findMany({ where: { company_id: companyId, date: { gte: new Date(from), lte: new Date(to) }, removed_at: null } });
  }

  /** One date's rows, from data that may cover many dates. */
  private rows(date: string, data: DayData, includeLeavers = false) {
    const midnight = Date.parse(`${date}T00:00:00Z`);
    const dayMs = DAY_MS;
    const { enrolled } = data;
    // Wide enough for a night shift that ends the next morning.
    const punches = data.punches
      .filter((p) => p.local >= midnight - DAY_MS && p.local < midnight + 2 * DAY_MS)
      .map(({ local, ...p }) => ({ ...p, at: (local - midnight) / 1000 }));
    const roster = data.roster.filter((r) => Math.abs(r.date.getTime() - midnight) <= DAY_MS);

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
      const working = includeLeavers || (row.employee.is_active && ['ACTIVE', 'ON_LEAVE'].includes(row.employee.employment_status));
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

    const leaves = new Map(data.leaves.filter((l) => l.date.getTime() === midnight).map((l) => [l.employee_id, l]));
    const holidayFor = data.holidays;
    const local = utcToLocal(new Date(), DEFAULT_TIMEZONE);
    const now = (Date.parse(`${local.date}T${local.time}Z`) - midnight) / 60_000;

    const limits = policyOn(data.policies, date) ?? DEVICE_DEFAULTS;
    // A device that has gone quiet: punches made after its last contact may not have arrived.
    const quiet = data.devices
      .filter((d) => d.last_connected_at && ['STALE', 'OFFLINE'].includes(healthOf(d, limits)))
      .map((d) => {
        const at = utcToLocal(d.last_connected_at!, DEFAULT_TIMEZONE);
        return { branch: d.location, since: (Date.parse(`${at.date}T${at.time}Z`) - midnight) / 60_000 };
      });
    const heard = data.devices.filter((d) => d.last_connected_at);
    const quietBefore = (end: number, workplace: string | null | undefined) => {
      const here = (b: { id: string; name: string } | null) => !!b && (b.id === workplace || b.name === workplace);
      // Someone whose branch has no device of its own may punch on any of them.
      const own = heard.some((d) => here(d.location));
      return quiet.some((q) => q.since < end && (!own || here(q.branch)));
    };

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
        let status: typeof result.status | 'AWAITING' = result.status;
        const flags = { ...result.flags, awaiting_data: false, clock: 0 };
        if (shift && now > plan(shift).start && quietBefore(plan(shift).end, p.employee?.work_location)) {
          if (status === 'ABSENT' || status === 'NOT_IN') {
            status = 'AWAITING';
            flags.awaiting_data = true;
          } else if (status === 'PRESENT' && (flags.missing.includes('CHECK_OUT') || flags.on_break)) {
            flags.awaiting_data = true;
            flags.missing = [];
            flags.on_break = false;
            flags.left_early = 0;
          }
        }
        // The furthest out of the clocks behind the punches used, in minutes.
        for (const x of counted) {
          const minutes = Math.round((x.clock_offset ?? 0) / 60);
          if (Math.abs(minutes) > limits.drift_minutes && Math.abs(minutes) > Math.abs(flags.clock)) flags.clock = minutes;
        }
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
          flags,
          // A PIN that matches nobody has no shift to be judged against.
          status: p.employee ? status : null,
          punches: own.map((x) => ({ ...x, role: roles[x.id] })),
        };
      })
      .sort((a, b) => (a.employee?.name ?? '~' + a.device_pin).localeCompare(b.employee?.name ?? '~' + b.device_pin));
  }

  /** The punches around the dates, and everyone's device PIN. */
  async load(companyId: string, from: string, to: string) {
    // Wide enough for every timezone and for night shifts either side.
    const [rows, enrollments] = await Promise.all([
      this.prisma.attendancePunch.findMany({
        where: { company_id: companyId, punched_at: { gte: new Date(Date.parse(from) - 1.5 * DAY_MS), lte: new Date(Date.parse(to) + 2.5 * DAY_MS) } },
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
        where: { company_id: companyId, OR: [{ end_date: null }, { end_date: { gte: new Date(from) } }] },
        select: { employee_id: true, device_pin: true },
      }),
    ]);

    const punches = rows.map((punch) => {
      const local = utcToLocal(punch.punched_at, punch.device?.timezone ?? DEFAULT_TIMEZONE);
      return {
        id: punch.id,
        time: local.time,
        /** The device's clock reading as milliseconds, to be measured from whichever date is asked for. */
        local: Date.parse(`${local.date}T${local.time}Z`),
        direction: punch.direction,
        device: punch.device?.name ?? null,
        source: punch.source,
        added_by: punch.added_by,
        clock_offset: punch.clock_offset_seconds,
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
