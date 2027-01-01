import { BadRequestException, Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { DEFAULT_TIMEZONE, utcToLocal } from '../attendance/local-day';
import { HolidayService } from '../holiday/holiday.service';
import { fromDay, isDay, toDay } from '../holiday/holiday-dates';
import { checkShift, ShiftShape } from './shift-time';
import { ScheduleDaysDto } from './dto';
import { addDays, Member, Rule } from './schedule-rules';
import { clashes, Kept, planRoster } from './roster';
import { breaches, hasLimits, LOOKBACK_DAYS, newlyBlocked, Worked } from './limits';

export const HORIZON_DAYS = 84; // 12 weeks (ARC-01)
const REFRESH_MS = 60 * 60 * 1000;

export const today = () => utcToLocal(new Date(), DEFAULT_TIMEZONE).date;

/** A stored assignment as the pure rules read it. */
const toRule = (a: any): Rule => ({
  id: a.id,
  slot: a.slot,
  target_type: a.target_type,
  target_id: a.target_id,
  template_id: a.template_id,
  weekdays: a.weekdays,
  rotation_days: a.rotation?.days ?? null,
  anchor_day: a.anchor_day,
  works_on_holidays: a.works_on_holidays,
  start_date: toDay(a.start_date),
  end_date: a.end_date ? toDay(a.end_date) : null,
});

/** A copied shift does not keep its type; a second window is what makes it a split one. */
const shapeOf = (s: { start_time: string; end_time: string; second_start_time?: string | null; second_end_time?: string | null }) =>
  ({ ...s, type: s.second_start_time ? 'SPLIT' : 'FIXED' }) as ShiftShape;

const toKept = (row: any): Kept => ({
  person: row.employee_id,
  date: toDay(row.date),
  slot: row.slot,
  changed: row.changed,
  times: row.template_id ? shapeOf(row) : null,
});

/** A stored shift as the limits read it. */
const toWorked = (row: any): Worked => ({ date: toDay(row.date), shape: shapeOf(row), minutes: row.counted_minutes ?? 0 });

const byPerson = <T>(items: T[], person: (item: T) => string) => {
  const map = new Map<string, T[]>();
  for (const item of items) map.set(person(item), [...(map.get(person(item)) ?? []), item]);
  return map;
};

/** Keeps the dated shifts of the coming weeks in step with the assignments. */
@Injectable()
export class ScheduleService implements OnModuleInit, OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger('Schedule');
  private timer: NodeJS.Timeout;

  constructor(private prisma: PrismaService, private holidays: HolidayService) {}

  onModuleInit() {
    this.holidays.onChange((companyId) => this.regenerate(companyId));
  }

  onApplicationBootstrap() {
    // Picks up new joiners, transfers and the next day of the horizon.
    const refresh = () => this.regenerateAll().catch((error) => this.logger.error(`Schedule refresh failed: ${error.message}`));
    this.timer = setInterval(refresh, REFRESH_MS);
    void refresh();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private async regenerateAll() {
    const companies = await this.prisma.shiftAssignment.findMany({ distinct: ['company_id'], select: { company_id: true } });
    for (const { company_id } of companies) await this.regenerate(company_id);
  }

  /** The active employees of a company with the locations they work at. */
  async members(companyId: string) {
    const [employees, locations] = await Promise.all([
      this.prisma.employee.findMany({
        where: { company_id: companyId, is_active: true, employment_status: { in: ['ACTIVE', 'ON_LEAVE'] } },
        select: { id: true, first_name: true, last_name: true, department_id: true, work_location: true },
        orderBy: [{ first_name: 'asc' }, { last_name: 'asc' }],
      }),
      this.prisma.location.findMany({ where: { company_id: companyId }, select: { id: true, name: true } }),
    ]);
    return employees.map((e) => {
      // Employees name their location by text, so match on either the id or the name.
      const work = e.work_location?.trim().toLowerCase();
      return {
        ...e,
        name: `${e.first_name} ${e.last_name}`,
        location_ids: locations.filter((l) => work && (work === l.id.toLowerCase() || work === l.name.trim().toLowerCase())).map((l) => l.id),
      };
    });
  }

  /**
   * Rebuilds the company's shifts from tomorrow. Today is only filled where empty, and earlier
   * days are never touched, so what people were expected to work stays as it was.
   */
  async regenerate(companyId: string) {
    const first = today();
    const [people, assignments, templates] = await Promise.all([
      this.members(companyId),
      this.prisma.shiftAssignment.findMany({
        where: { company_id: companyId, OR: [{ end_date: null }, { end_date: { gte: fromDay(first) } }] },
        include: { rotation: true },
      }),
      this.prisma.shiftTemplate.findMany({ where: { company_id: companyId }, include: { breaks: true, break_policy: { include: { rules: true } } } }),
    ]);

    const rules: Rule[] = assignments.map(toRule);
    const shifts = new Map(templates.map((t) => [t.id, this.snapshot(t)]));

    const days = Array.from({ length: HORIZON_DAYS }, (_, i) => addDays(first, i));
    const holidays = await this.holidays.forDays(companyId, days, people);
    const existing = await this.prisma.scheduledShift.findMany({
      where: {
        company_id: companyId,
        date: { gte: fromDay(addDays(first, -1)) },
        OR: [{ date: { lte: fromDay(first) } }, { changed: true }],
      },
    });
    const { rows, dropped } = planRoster({
      rules,
      people: people as Member[],
      days,
      holiday: (i, person) => !!holidays[i].get(person),
      times: (id) => (shifts.has(id) ? shapeOf(shifts.get(id)!) : undefined),
      kept: existing.map(toKept),
    });
    if (dropped.length) this.logger.warn(`${dropped.length} additional shifts left out because they overlap another (company ${companyId})`);

    await this.prisma.$transaction([
      this.prisma.scheduledShift.deleteMany({ where: { company_id: companyId, date: { gt: fromDay(first) }, changed: false } }),
      // Skips today's existing rows and days set by hand.
      this.prisma.scheduledShift.createMany({
        data: rows.map((r) => ({
          company_id: companyId,
          employee_id: r.person,
          date: fromDay(r.date),
          slot: r.slot,
          assignment_id: r.rule.id,
          source: r.rule.target_type,
          ...(r.template_id ? shifts.get(r.template_id) : {}),
        })),
        skipDuplicates: true,
      }),
    ]);
  }

  /** The shift limits, by the date they start. */
  private limits(companyId: string) {
    return this.prisma.attendancePolicy.findMany({ where: { company_id: companyId } });
  }

  private rostered(companyId: string, from: string, to: string, people?: string[]) {
    return this.prisma.scheduledShift.findMany({
      where: { company_id: companyId, template_id: { not: null }, date: { gte: fromDay(from), lte: fromDay(to) }, ...(people && { employee_id: { in: people } }) },
    });
  }

  /**
   * Refuses a change to the assignments that would make an additional shift overlap another, or
   * break a shift limit set to refuse, in the coming weeks. `change` returns the rules as they would be.
   */
  async checkOverlap(companyId: string, change: (rules: Rule[]) => Rule[]) {
    const first = today();
    const [people, assignments, templates] = await Promise.all([
      this.members(companyId),
      this.prisma.shiftAssignment.findMany({ where: { company_id: companyId }, include: { rotation: true } }),
      this.prisma.shiftTemplate.findMany({ where: { company_id: companyId }, include: { breaks: true, break_policy: { include: { rules: true } } } }),
    ]);
    const current = assignments.map(toRule);
    const proposed = change(current);
    const versions = await this.limits(companyId);
    const blocking = versions.some((v) => v.limit_action === 'BLOCK' && hasLimits(v));
    // Without an additional shift anywhere there is nothing to collide with.
    if (!blocking && !proposed.some((r) => (r.slot ?? 1) > 1)) return;

    const days = Array.from({ length: HORIZON_DAYS }, (_, i) => addDays(first, i + 1));
    const holidays = await this.holidays.forDays(companyId, days, people);
    const byId = new Map(templates.map((t) => [t.id, t as unknown as ShiftShape]));
    // What is already fixed: worked days, today, and days set by hand.
    const stored = (await this.rostered(companyId, addDays(first, -LOOKBACK_DAYS), addDays(first, HORIZON_DAYS))).filter(
      (row) => toDay(row.date) <= first || row.changed,
    );
    const plan = (rules: Rule[]) =>
      planRoster({
        rules,
        people: people as Member[],
        days,
        holiday: (i, person) => !!holidays[i].get(person),
        times: (id) => byId.get(id),
        kept: stored.map(toKept),
      });
    const was = plan(current);
    const will = plan(proposed);
    const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? 'someone';

    const before = new Set(was.dropped.map((d) => `${d.person}|${d.date}|${d.slot}`));
    const added = will.dropped.find((d) => !before.has(`${d.person}|${d.date}|${d.slot}`));
    if (added) throw new BadRequestException(`Two shifts of ${nameOf(added.person)} would overlap or be less than an hour apart on ${added.date}.`);
    if (!blocking) return;

    const minutes = new Map(templates.map((t) => [t.id, this.snapshot(t).counted_minutes]));
    const fixed = byPerson(stored, (row) => row.employee_id);
    const shiftsOf = (rows: typeof was.rows) => byPerson(rows.filter((r) => r.template_id && byId.has(r.template_id)), (r) => r.person);
    const old = shiftsOf(was.rows);
    for (const [person, rows] of shiftsOf(will.rows)) {
      const kept = (fixed.get(person) ?? []).map(toWorked);
      const worked = (list: typeof rows) => [
        ...kept,
        ...list.map((r) => ({ date: r.date, shape: byId.get(r.template_id!)!, minutes: minutes.get(r.template_id!)! })),
      ];
      const breach = newlyBlocked(worked(old.get(person) ?? []), worked(rows), versions);
      if (breach) throw new BadRequestException(`${nameOf(person)} on ${breach.date}: ${breach.text}.`);
    }
  }

  /**
   * Sets particular days by hand. These are marked as changed, so generating from assignments
   * leaves them alone. Past days cannot be changed.
   */
  async setDays(dto: ScheduleDaysDto) {
    const { company_id } = dto;
    // The last change wins if a day is listed twice.
    const cells = [...new Map(dto.cells.map((c) => [`${c.employee_id}|${c.date}`, c])).values()];
    if (!cells.length) throw new BadRequestException('Nothing to change.');
    if (cells.some((c) => !isDay(c.date))) throw new BadRequestException('Enter valid dates.');
    if (cells.some((c) => c.date < today())) throw new BadRequestException('Past days cannot be changed.');
    if (cells.some((c) => c.date > addDays(today(), 366))) throw new BadRequestException('Change days within a year from today.');
    const people = await this.members(company_id);
    const members = new Map(people.map((p) => [p.id, p.name]));
    if (cells.some((c) => !members.has(c.employee_id))) throw new BadRequestException('Choose active employees of this company.');

    const wanted = [...new Set(cells.flatMap((c) => c.template_ids))];
    const templates = await this.prisma.shiftTemplate.findMany({
      where: { id: { in: wanted }, company_id, is_active: true, removed_at: null },
      include: { breaks: true, break_policy: { include: { rules: true } } },
    });
    if (templates.length !== wanted.length) throw new BadRequestException('Shift not found or inactive.');
    const shifts = new Map(templates.map((t) => [t.id, this.snapshot(t)]));
    // Numbered in the order they are worked.
    const ordered = cells.map((c) => ({
      ...c,
      shifts: [...new Set(c.template_ids)].map((id) => shifts.get(id)!).sort((a, b) => a.start_time.localeCompare(b.start_time)),
    }));

    // No overlaps within a day, or with the days either side.
    const dayTimes = new Map(ordered.map((c) => [`${c.employee_id}|${c.date}`, c.shifts.map(shapeOf)]));
    const neighbours = await this.prisma.scheduledShift.findMany({
      where: {
        company_id,
        employee_id: { in: [...new Set(cells.map((c) => c.employee_id))] },
        date: { in: [...new Set(cells.flatMap((c) => [addDays(c.date, -1), addDays(c.date, 1)]))].map(fromDay) },
        template_id: { not: null },
      },
    });
    const stored = new Map<string, ShiftShape[]>();
    for (const row of neighbours) {
      const key = `${row.employee_id}|${toDay(row.date)}`;
      stored.set(key, [...(stored.get(key) ?? []), toKept(row).times!]);
    }
    for (const c of ordered) {
      const own = c.shifts.map(shapeOf);
      const clash = own.some(
        (shape, i) =>
          own.slice(i + 1).some((other) => clashes(shape, other)) ||
          [-1, 1].some((apart) => {
            const key = `${c.employee_id}|${addDays(c.date, apart)}`;
            return (dayTimes.get(key) ?? stored.get(key) ?? []).some((other) => clashes(shape, other, apart));
          }),
      );
      // A single shift against its neighbours was never refused; only several a day are.
      if (clash && own.length > 1) {
        throw new BadRequestException(`Shifts of ${members.get(c.employee_id)} on ${c.date} overlap or are less than an hour apart.`);
      }
    }

    const versions = await this.limits(company_id);
    if (versions.some((v) => v.limit_action === 'BLOCK' && hasLimits(v))) {
      const dates = cells.map((c) => c.date).sort();
      const around = await this.rostered(
        company_id,
        addDays(dates[0], -LOOKBACK_DAYS),
        addDays(dates[dates.length - 1], LOOKBACK_DAYS),
        [...new Set(cells.map((c) => c.employee_id))],
      );
      const replaced = new Set(cells.map((c) => `${c.employee_id}|${c.date}`));
      for (const [person, rows] of byPerson(ordered, (c) => c.employee_id)) {
        const own = around.filter((row) => row.employee_id === person);
        const after = [
          ...own.filter((row) => !replaced.has(`${person}|${toDay(row.date)}`)).map(toWorked),
          ...rows.flatMap((c) => c.shifts.map((shift) => ({ date: c.date, shape: shapeOf(shift), minutes: shift.counted_minutes }))),
        ];
        const breach = newlyBlocked(own.map(toWorked), after, versions);
        if (breach) throw new BadRequestException(`${members.get(person)} on ${breach.date}: ${breach.text}.`);
      }
    }

    const key = (c: (typeof cells)[number]) => ({ company_id, employee_id: c.employee_id, date: fromDay(c.date) });
    await this.prisma.$transaction([
      this.prisma.scheduledShift.deleteMany({ where: { company_id, OR: cells.map(key) } }),
      this.prisma.scheduledShift.createMany({
        data: ordered.flatMap((c) =>
          (c.shifts.length ? c.shifts : [null]).map((shift, i) => ({ ...key(c), slot: i + 1, source: 'MANUAL', changed: true, ...(shift ?? {}) })),
        ),
      }),
    ]);
    return { changed: cells.length };
  }

  private snapshot(template: any) {
    const rules = template.break_policy?.rules ?? [];
    return {
      template_id: template.id,
      name: template.name,
      start_time: template.start_time,
      end_time: template.end_time,
      second_start_time: template.second_start_time,
      second_end_time: template.second_end_time,
      counted_minutes: checkShift(template as ShiftShape, template.breaks, rules).counted_minutes,
      breaks: template.breaks.map((b) => {
        const rule = rules.find((r) => r.id === b.rule_id);
        return { name: rule?.name, paid: rule?.paid, auto_deduct: rule?.auto_deduct, after_minutes: b.after_minutes, length_minutes: b.length_minutes };
      }),
      early_start_minutes: template.early_start_minutes,
      late_after_minutes: template.late_after_minutes,
      left_early_minutes: template.left_early_minutes,
      stayed_late_minutes: template.stayed_late_minutes,
    };
  }

  /**
   * Extra shifts the assignments give on these dates that are not on the roster because they
   * would overlap another, so that someone can see it and put it right.
   */
  private async leftOut(companyId: string, dates: string[], people: Awaited<ReturnType<ScheduleService['members']>>) {
    const now = today();
    const days = dates.filter((d) => d > now && d < addDays(now, HORIZON_DAYS));
    if (!days.length) return [];
    const assignments = await this.prisma.shiftAssignment.findMany({ where: { company_id: companyId }, include: { rotation: true } });
    if (!assignments.some((a) => a.slot > 1)) return [];

    const [templates, byHand, holidays] = await Promise.all([
      this.prisma.shiftTemplate.findMany({ where: { company_id: companyId } }),
      this.prisma.scheduledShift.findMany({
        where: { company_id: companyId, changed: true, date: { gte: fromDay(addDays(days[0], -1)), lte: fromDay(days[days.length - 1]) } },
      }),
      this.holidays.forDays(companyId, days, people),
    ]);
    const byId = new Map(templates.map((t) => [t.id, t]));
    const { dropped } = planRoster({
      rules: assignments.map(toRule),
      people: people as Member[],
      days,
      holiday: (i, person) => !!holidays[i].get(person),
      times: (id) => byId.get(id) as unknown as ShiftShape | undefined,
      kept: byHand.map(toKept),
    });
    return dropped.map((d) => ({
      name: people.find((p) => p.id === d.person)?.name ?? '',
      date: d.date,
      shift: byId.get(d.template_id!)?.name ?? '',
    }));
  }

  /** Shift limits broken on the dates shown, whether they are set to refuse or only to warn. */
  private async warnings(companyId: string, dates: string[], people: Awaited<ReturnType<ScheduleService['members']>>) {
    const versions = await this.limits(companyId);
    if (!versions.some(hasLimits)) return [];
    const rows = await this.rostered(companyId, addDays(dates[0], -LOOKBACK_DAYS), dates[dates.length - 1]);
    const own = byPerson(rows, (row) => row.employee_id);
    return people.flatMap((p) =>
      breaches((own.get(p.id) ?? []).map(toWorked), versions)
        .filter((b) => b.date >= dates[0])
        .map((b) => ({ name: p.name, date: b.date, text: b.text })),
    );
  }

  /** Each employee's days, with holidays marked. */
  async view(companyId: string, from: string, days: number) {
    if (!companyId || !isDay(from) || !Number.isInteger(days) || days < 1 || days > 42) {
      throw new BadRequestException('companyId, from (YYYY-MM-DD) and days (1 to 42) are required');
    }
    const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
    const [people, shifts] = await Promise.all([
      this.members(companyId),
      this.prisma.scheduledShift.findMany({
        where: { company_id: companyId, date: { gte: fromDay(from), lte: fromDay(dates[days - 1]) } },
      }),
    ]);
    const holidays = await this.holidays.forDays(companyId, dates, people);
    const byKey = new Map<string, typeof shifts>();
    for (const s of shifts) {
      const key = `${s.employee_id}|${toDay(s.date)}`;
      byKey.set(key, [...(byKey.get(key) ?? []), s]);
    }
    return {
      dates,
      left_out: await this.leftOut(companyId, dates, people),
      warnings: await this.warnings(companyId, dates, people),
      employees: people.map((p) => ({
        id: p.id,
        name: p.name,
        days: dates.map((day, i) => {
          const rows = byKey.get(`${p.id}|${day}`) ?? [];
          const working = rows.filter((s) => s.template_id).sort((a, b) => a.start_time!.localeCompare(b.start_time!));
          return {
            date: day,
            holiday: holidays[i].get(p.id) ?? null,
            shifts: working.map((s) => ({ template_id: s.template_id, name: s.name, start_time: s.start_time, end_time: s.end_time, second_start_time: s.second_start_time, second_end_time: s.second_end_time })),
            off: rows.length > 0 && !working.length,
            source: (working[0] ?? rows[0])?.source ?? null,
            changed: rows.some((s) => s.changed),
          };
        }),
      })),
    };
  }
}
