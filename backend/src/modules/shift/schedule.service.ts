import { BadRequestException, Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { DEFAULT_TIMEZONE, utcToLocal } from '../attendance/local-day';
import { HolidayService } from '../holiday/holiday.service';
import { fromDay, isDay, toDay } from '../holiday/holiday-dates';
import { checkShift, ShiftShape } from './shift-time';
import { ScheduleDaysDto } from './dto';
import { addDays, Member, Rule, ruleFor, shiftOn } from './schedule-rules';

export const HORIZON_DAYS = 84; // 12 weeks (ARC-01)
const REFRESH_MS = 60 * 60 * 1000;

export const today = () => utcToLocal(new Date(), DEFAULT_TIMEZONE).date;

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

    const rules: Rule[] = assignments.map((a) => ({
      id: a.id,
      target_type: a.target_type as Rule['target_type'],
      target_id: a.target_id,
      template_id: a.template_id,
      weekdays: a.weekdays,
      rotation_days: a.rotation?.days ?? null,
      anchor_day: a.anchor_day,
      works_on_holidays: a.works_on_holidays,
      start_date: toDay(a.start_date),
      end_date: a.end_date ? toDay(a.end_date) : null,
    }));
    const shifts = new Map(templates.map((t) => [t.id, this.snapshot(t)]));

    const days = Array.from({ length: HORIZON_DAYS }, (_, i) => addDays(first, i));
    const holidays = await this.holidays.forDays(companyId, days, people);
    const rows = [];
    for (const [i, day] of days.entries()) {
      for (const person of people as Member[]) {
        const rule = ruleFor(rules, person, day);
        if (!rule) continue;
        const templateId = shiftOn(rule, day, !!holidays[i].get(person.id));
        rows.push({
          company_id: companyId,
          employee_id: person.id,
          date: fromDay(day),
          assignment_id: rule.id,
          source: rule.target_type,
          ...(templateId ? shifts.get(templateId) : {}),
        });
      }
    }

    await this.prisma.$transaction([
      this.prisma.scheduledShift.deleteMany({ where: { company_id: companyId, date: { gt: fromDay(first) }, changed: false } }),
      // Skips today's existing rows and days set by hand.
      this.prisma.scheduledShift.createMany({ data: rows, skipDuplicates: true }),
    ]);
  }

  /**
   * Sets particular days by hand. These are marked as changed, so generating from assignments
   * leaves them alone until they are put back to normal. Past days cannot be changed.
   */
  async setDays(dto: ScheduleDaysDto) {
    const { company_id, from, to } = dto;
    if (!isDay(from) || !isDay(to) || to < from) throw new BadRequestException('Enter valid dates.');
    if (from < today()) throw new BadRequestException('Past days cannot be changed.');
    if (to > addDays(from, HORIZON_DAYS - 1)) throw new BadRequestException(`Change at most ${HORIZON_DAYS} days at once.`);
    const members = new Set((await this.members(company_id)).map((p) => p.id));
    const ids = [...new Set(dto.employee_ids)];
    if (!ids.length || ids.some((id) => !members.has(id))) throw new BadRequestException('Choose active employees of this company.');

    const where = { company_id, employee_id: { in: ids }, date: { gte: fromDay(from), lte: fromDay(to) } };
    if (dto.reset) {
      await this.prisma.scheduledShift.deleteMany({ where: { ...where, changed: true } });
      await this.regenerate(company_id);
      return { changed: ids.length };
    }

    let shift = {};
    if (dto.template_id) {
      const template = await this.prisma.shiftTemplate.findFirst({
        where: { id: dto.template_id, company_id, is_active: true, removed_at: null },
        include: { breaks: true, break_policy: { include: { rules: true } } },
      });
      if (!template) throw new BadRequestException('Shift not found or inactive.');
      shift = this.snapshot(template);
    }

    const rows = [];
    for (let day = from; day <= to; day = addDays(day, 1)) {
      for (const employee_id of ids) {
        rows.push({ company_id, employee_id, date: fromDay(day), source: 'MANUAL', changed: true, ...shift });
      }
    }
    await this.prisma.$transaction([
      this.prisma.scheduledShift.deleteMany({ where }),
      this.prisma.scheduledShift.createMany({ data: rows }),
    ]);
    return { changed: ids.length };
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
        return { name: rule?.name, paid: rule?.paid, after_minutes: b.after_minutes, length_minutes: b.length_minutes };
      }),
      early_start_minutes: template.early_start_minutes,
      late_after_minutes: template.late_after_minutes,
      left_early_minutes: template.left_early_minutes,
      stayed_late_minutes: template.stayed_late_minutes,
    };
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
    const byKey = new Map(shifts.map((s) => [`${s.employee_id}|${toDay(s.date)}`, s]));
    return {
      dates,
      employees: people.map((p) => ({
        id: p.id,
        name: p.name,
        days: dates.map((day, i) => {
          const s = byKey.get(`${p.id}|${day}`);
          return {
            date: day,
            holiday: holidays[i].get(p.id) ?? null,
            shift: s?.template_id ? { name: s.name, start_time: s.start_time, end_time: s.end_time, second_start_time: s.second_start_time, second_end_time: s.second_end_time } : null,
            off: !!s && !s.template_id,
            source: s?.source ?? null,
            changed: s?.changed ?? false,
          };
        }),
      })),
    };
  }
}
