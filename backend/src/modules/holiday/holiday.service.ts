import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { AddHolidaysDto, HolidayDto, HolidayTargetDto } from './dto';
import { appliesTo, fromDay, isDay, occurrence, Person, toDay } from './holiday-dates';

const MAX_DAYS = 31;

const targetKey = (targets: { type: string; target_id: string }[]) =>
  targets.map((t) => `${t.type}:${t.target_id}`).sort().join(',');

@Injectable()
export class HolidayService {
  private listeners: ((companyId: string) => Promise<void>)[] = [];

  constructor(private prisma: PrismaService) {}

  /** For modules that build on the holidays. This one stays unaware of them. */
  onChange(listener: (companyId: string) => Promise<void>) {
    this.listeners.push(listener);
  }

  private async changed(companyId: string) {
    for (const listener of this.listeners) await listener(companyId);
  }

  private live(companyId: string) {
    return this.prisma.holiday.findMany({ where: { company_id: companyId, removed_at: null }, include: { targets: true } });
  }

  /** The holidays of one year, earliest first, with the names of who they apply to. */
  async list(companyId: string, year: number) {
    if (!companyId || !Number.isInteger(year) || year < 1900 || year > 2200) {
      throw new BadRequestException('companyId and year are required');
    }
    const rows = (await this.live(companyId)).flatMap((h) => {
      const when = occurrence(h, year);
      return when ? [{ h, when }] : [];
    });
    const names = await this.targetNames(rows.flatMap((r) => r.h.targets));
    return rows
      .sort((a, b) => a.when.start.localeCompare(b.when.start) || a.h.name.localeCompare(b.h.name))
      .map(({ h, when }) => ({
        id: h.id,
        name: h.name,
        start_date: when.start,
        end_date: when.end,
        // The date it was first entered, which is what an edit changes.
        first_date: toDay(h.start_date),
        repeats_yearly: h.repeats_yearly,
        source: h.source,
        country_code: h.country_code,
        targets: h.targets.map((t) => ({ type: t.type, target_id: t.target_id, name: names.get(t.target_id) ?? 'Removed' })),
      }));
  }

  /**
   * Adds holidays in one go (single, by country and import all use this). One that is already
   * there with the same name, date and people is skipped, so repeating an import adds nothing.
   */
  async add(dto: AddHolidaysDto, userId?: string) {
    dto.holidays.forEach((h) => this.validate(h));
    await this.checkTargets(dto.company_id, dto.holidays.flatMap((h) => h.targets ?? []));

    const existing = await this.live(dto.company_id);
    const added = new Set<string>();
    const fresh = dto.holidays.filter((h) => {
      const year = Number(h.start_date.slice(0, 4));
      const name = h.name.trim().toLowerCase();
      const targets = targetKey(h.targets ?? []);
      const country = h.country_code ?? '';
      const key = `${name}|${h.start_date}|${country}|${targets}`;
      if (added.has(key)) return false;
      added.add(key);
      return !existing.some(
        (e) =>
          e.name.toLowerCase() === name &&
          (e.country_code ?? '') === country &&
          occurrence(e, year)?.start === h.start_date &&
          targetKey(e.targets) === targets,
      );
    });

    await this.prisma.$transaction(
      fresh.map((h) =>
        this.prisma.holiday.create({
          data: {
            company_id: dto.company_id,
            ...this.fields(h),
            source: h.source ?? 'custom',
            country_code: h.country_code ?? null,
            created_by: userId ?? null,
            targets: { create: this.unique(h.targets) },
          },
        }),
      ),
    );
    if (fresh.length) await this.changed(dto.company_id);
    return { added: fresh.length, skipped: dto.holidays.length - fresh.length };
  }

  async update(id: string, dto: HolidayDto) {
    const row = await this.find(id);
    this.validate(dto);
    await this.checkTargets(row.company_id, dto.targets ?? []);
    await this.prisma.holiday.update({
      where: { id },
      data: { ...this.fields(dto), targets: { deleteMany: {}, create: this.unique(dto.targets) } },
    });
    await this.changed(row.company_id);
    return { id };
  }

  async remove(id: string) {
    const row = await this.find(id);
    await this.prisma.holiday.update({ where: { id }, data: { removed_at: new Date() } });
    await this.changed(row.company_id);
    return { id };
  }

  /**
   * For Time & Attendance: which holiday, if any, each of these people has on the day, and the
   * day's holidays as a whole. Read only.
   */
  async forDay(companyId: string, day: string, people: Person[]) {
    return (await this.forDays(companyId, [day], people))[0];
  }

  /** The same for several days, reading the holidays once. */
  async forDays(companyId: string, days: string[], people: Person[]) {
    const all = await this.live(companyId);
    const locations = await this.targetNames(all.flatMap((h) => h.targets.filter((t) => t.type === 'location')));
    return days.map((day) => {
      const holidays = all.filter((h) => {
        const when = occurrence(h, Number(day.slice(0, 4)));
        return !!when && when.start <= day && day <= when.end;
      });
      return new Map(
        people.map((p) => [p.id, holidays.find((h) => appliesTo(h.targets, p, locations))?.name ?? null] as const),
      );
    });
  }

  private async find(id: string) {
    const row = await this.prisma.holiday.findFirst({ where: { id, removed_at: null } });
    if (!row) throw new NotFoundException('Holiday not found');
    return row;
  }

  private fields(h: HolidayDto) {
    return {
      name: h.name.trim(),
      start_date: fromDay(h.start_date),
      end_date: fromDay(h.end_date),
      repeats_yearly: !!h.repeats_yearly,
    };
  }

  private unique(targets: HolidayTargetDto[] = []) {
    return [...new Map(targets.map((t) => [`${t.type}:${t.target_id}`, { type: t.type, target_id: t.target_id }])).values()];
  }

  private validate(h: HolidayDto) {
    if (!h.name.trim()) throw new BadRequestException('Enter a holiday name');
    if (!isDay(h.start_date) || !isDay(h.end_date)) throw new BadRequestException(`${h.name}: that date does not exist`);
    if (h.end_date < h.start_date) throw new BadRequestException(`${h.name}: the last day is before the first`);
    const days = (fromDay(h.end_date).getTime() - fromDay(h.start_date).getTime()) / 86_400_000 + 1;
    if (days > MAX_DAYS) throw new BadRequestException(`${h.name}: a holiday can be at most ${MAX_DAYS} days`);
    if (h.repeats_yearly && days > 1) throw new BadRequestException(`${h.name}: only a one-day holiday can repeat every year`);
  }

  /** Every chosen location, department and employee must belong to the holiday's company. */
  private async checkTargets(companyId: string, targets: HolidayTargetDto[]) {
    const ids = (type: string) => [...new Set(targets.filter((t) => t.type === type).map((t) => t.target_id))];
    const where = (list: string[]) => ({ where: { company_id: companyId, id: { in: list } } });
    const [locations, departments, employees] = [ids('location'), ids('department'), ids('employee')];
    const [a, b, c] = await Promise.all([
      locations.length ? this.prisma.location.count(where(locations)) : 0,
      departments.length ? this.prisma.department.count(where(departments)) : 0,
      employees.length ? this.prisma.employee.count(where(employees)) : 0,
    ]);
    if (a !== locations.length || b !== departments.length || c !== employees.length) {
      throw new BadRequestException('A chosen location, department or employee is not part of this company');
    }
  }

  private async targetNames(targets: { type: string; target_id: string }[]) {
    const ids = (type: string) => [...new Set(targets.filter((t) => t.type === type).map((t) => t.target_id))];
    const [locations, departments, employees] = await Promise.all([
      this.prisma.location.findMany({ where: { id: { in: ids('location') } }, select: { id: true, name: true } }),
      this.prisma.department.findMany({ where: { id: { in: ids('department') } }, select: { id: true, name: true } }),
      this.prisma.employee.findMany({ where: { id: { in: ids('employee') } }, select: { id: true, first_name: true, last_name: true } }),
    ]);
    return new Map<string, string>([
      ...locations.map((l) => [l.id, l.name] as const),
      ...departments.map((d) => [d.id, d.name] as const),
      ...employees.map((e) => [e.id, `${e.first_name} ${e.last_name}`] as const),
    ]);
  }
}
