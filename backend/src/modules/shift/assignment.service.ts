import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { fromDay, isDay, toDay } from '../holiday/holiday-dates';
import { AssignmentDto, RotationDto } from './dto';
import { addDays, matches, Member, Rule, ruleFor } from './schedule-rules';
import { ScheduleService, today } from './schedule.service';

@Injectable()
export class AssignmentService {
  constructor(private prisma: PrismaService, private schedule: ScheduleService) {}

  /** Read while checking a rotation, for the overlap check that follows. */
  private readonly rotationDays = new Map<string, string[]>();

  // ------------------------------------------------------------ rotations

  rotations(companyId: string) {
    if (!companyId) throw new BadRequestException('companyId is required');
    return this.prisma.rotationPattern.findMany({ where: { company_id: companyId }, orderBy: { name: 'asc' } });
  }

  async createRotation(dto: RotationDto) {
    await this.checkRotation(dto);
    return this.prisma.rotationPattern.create({
      data: { company_id: dto.company_id, name: dto.name.trim(), days: dto.days, is_active: dto.is_active ?? true },
    });
  }

  async updateRotation(id: string, dto: RotationDto) {
    const current = await this.prisma.rotationPattern.findFirst({ where: { id } });
    if (!current) throw new NotFoundException('Rotation not found');
    await this.checkRotation({ ...dto, company_id: current.company_id }, id);
    const row = await this.prisma.rotationPattern.update({
      where: { id },
      data: { name: dto.name.trim(), days: dto.days, is_active: dto.is_active ?? current.is_active },
    });
    await this.schedule.regenerate(current.company_id);
    return row;
  }

  /** Switching one off stops new assignments; people already on it keep following it. */
  async setRotationActive(id: string, active: boolean) {
    const current = await this.prisma.rotationPattern.findFirst({ where: { id } });
    if (!current) throw new NotFoundException('Rotation not found');
    if (active) {
      const wanted = [...new Set(current.days.filter(Boolean))];
      const usable = await this.prisma.shiftTemplate.count({ where: { id: { in: wanted }, company_id: current.company_id, is_active: true, removed_at: null } });
      if (usable !== wanted.length) throw new BadRequestException('A day uses a shift that is inactive. Edit the rotation first.');
    }
    await this.prisma.rotationPattern.update({ where: { id }, data: { is_active: active } });
    return { id, is_active: active };
  }

  private async checkRotation(dto: RotationDto, id?: string) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Enter a rotation name.');
    const same = await this.prisma.rotationPattern.findFirst({
      where: { company_id: dto.company_id, name: { equals: name, mode: 'insensitive' }, NOT: id ? { id } : undefined },
    });
    if (same) throw new BadRequestException(`There is already a rotation called "${name}".`);
    const wanted = [...new Set(dto.days.filter(Boolean))];
    if (!wanted.length) throw new BadRequestException('A rotation needs at least one working day.');
    const found = await this.prisma.shiftTemplate.count({ where: { id: { in: wanted }, company_id: dto.company_id, is_active: true, removed_at: null } });
    if (found !== wanted.length) throw new BadRequestException('A day uses a shift that is inactive or not in this company.');
  }

  // ------------------------------------------------------------ assignments

  async targets(companyId: string) {
    if (!companyId) throw new BadRequestException('companyId is required');
    const [employees, departments, locations] = await Promise.all([
      this.schedule.members(companyId),
      this.prisma.department.findMany({ where: { company_id: companyId }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
      this.prisma.location.findMany({ where: { company_id: companyId }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    ]);
    return { employees: employees.map((e) => ({ id: e.id, name: e.name })), departments, locations };
  }

  async list(companyId: string) {
    const names = await this.targets(companyId);
    const all = new Map([...names.employees, ...names.departments, ...names.locations].map((t) => [t.id, t.name]));
    const rows = await this.prisma.shiftAssignment.findMany({
      where: { company_id: companyId },
      include: { template: { select: { name: true } }, rotation: { select: { name: true } } },
      orderBy: [{ start_date: 'desc' }, { created_at: 'desc' }],
    });
    const people = (await this.schedule.members(companyId)) as Member[];
    const rules = rows.map((a) => ({
      ...a,
      start_date: toDay(a.start_date),
      end_date: a.end_date ? toDay(a.end_date) : null,
    })) as unknown as Rule[];
    const now = today();

    return rows.map(({ template, rotation, ...a }, i) => ({
      ...a,
      // People it is meant to cover who follow another, more specific assignment instead.
      overridden_count:
        a.target_type === 'EMPLOYEE' || (rules[i].end_date && rules[i].end_date < now)
          ? 0
          : people.filter((p) => {
              const day = rules[i].start_date > now ? rules[i].start_date : now;
              const winner = matches(rules[i], p) && ruleFor(rules.filter((r) => r.slot === rules[i].slot), p, day);
              return !!winner && winner.id !== a.id && winner.target_type !== a.target_type;
            }).length,
      start_date: toDay(a.start_date),
      end_date: a.end_date ? toDay(a.end_date) : null,
      target_name: a.target_type === 'COMPANY' ? 'Everyone' : (all.get(a.target_id) ?? 'Removed'),
      template_name: template?.name ?? null,
      rotation_name: rotation?.name ?? null,
    }));
  }

  /** An earlier assignment to the same people is closed the day before the new one starts. */
  async create(dto: AssignmentDto) {
    const { company_id, target_type } = dto;
    const target_id = target_type === 'COMPANY' ? null : dto.target_id;
    const end = dto.end_date || null;
    if (!isDay(dto.start_date) || (end && !isDay(end))) throw new BadRequestException('Enter valid dates.');
    if (end && end < dto.start_date) throw new BadRequestException('The end date is before the start date.');
    await this.checkTarget(company_id, target_type, target_id);

    await this.checkWork(dto);
    // Each extra shift gets a number of its own, so it never replaces another.
    const highest = dto.extra ? await this.prisma.shiftAssignment.aggregate({ where: { company_id }, _max: { slot: true } }) : null;
    const slot = highest ? Math.max(highest._max.slot ?? 1, 1) + 1 : 1;

    const overlapping = await this.prisma.shiftAssignment.findMany({
      where: {
        company_id,
        target_type,
        target_id,
        slot,
        start_date: end ? { lte: fromDay(end) } : undefined,
        OR: [{ end_date: null }, { end_date: { gte: fromDay(dto.start_date) } }],
      },
    });
    const later = overlapping.find((a) => toDay(a.start_date) >= dto.start_date);
    if (later) {
      throw new BadRequestException(`There is already an assignment for them from ${toDay(later.start_date)}. Remove it first.`);
    }
    await this.schedule.checkOverlap(company_id, (rules) => [
      ...rules.map((r) => (overlapping.some((a) => a.id === r.id) ? { ...r, end_date: addDays(dto.start_date, -1) } : r)),
      this.proposed('new', slot, target_type, target_id, dto, dto.start_date, end),
    ]);

    const [, row] = await this.prisma.$transaction([
      this.prisma.shiftAssignment.updateMany({
        where: { id: { in: overlapping.map((a) => a.id) } },
        data: { end_date: fromDay(addDays(dto.start_date, -1)) },
      }),
      this.prisma.shiftAssignment.create({
        data: {
          company_id,
          target_type,
          target_id,
          slot,
          ...this.work(dto),
          start_date: fromDay(dto.start_date),
          end_date: end ? fromDay(end) : null,
        },
      }),
    ]);
    await this.schedule.regenerate(company_id);
    return row;
  }

  /**
   * Changes what an assignment gives, not who it is for. Days up to today keep their shift.
   * The start date can move only while the assignment has not begun.
   */
  async update(id: string, dto: AssignmentDto) {
    const row = await this.prisma.shiftAssignment.findFirst({ where: { id } });
    if (!row) throw new NotFoundException('Assignment not found');
    const now = today();
    if (row.end_date && toDay(row.end_date) < now) throw new BadRequestException('This assignment has ended and cannot be changed.');
    const oldStart = toDay(row.start_date);
    const started = oldStart <= now;
    const start = started ? oldStart : dto.start_date;
    const end = dto.end_date || null;
    if (!isDay(start) || (end && !isDay(end))) throw new BadRequestException('Enter valid dates.');
    if (end && end < start) throw new BadRequestException('The end date is before the start date.');
    if (started && end && end < now) throw new BadRequestException('The end date cannot be in the past.');
    if (!started && start <= now) throw new BadRequestException('The start date must stay after today.');
    await this.checkWork({ ...dto, company_id: row.company_id });

    // An assignment that was closed to make room for this one follows its start date.
    const previous = await this.prisma.shiftAssignment.findFirst({
      where: { company_id: row.company_id, target_type: row.target_type, target_id: row.target_id, slot: row.slot, id: { not: id }, end_date: fromDay(addDays(oldStart, -1)) },
    });
    const clash = await this.prisma.shiftAssignment.findFirst({
      where: {
        company_id: row.company_id,
        target_type: row.target_type,
        target_id: row.target_id,
        slot: row.slot,
        id: { notIn: previous ? [id, previous.id] : [id] },
        start_date: end ? { lte: fromDay(end) } : undefined,
        OR: [{ end_date: null }, { end_date: { gte: fromDay(start) } }],
      },
    });
    if (clash) throw new BadRequestException(`These dates overlap their assignment from ${toDay(clash.start_date)}.`);
    if (previous && start <= toDay(previous.start_date)) {
      throw new BadRequestException(`They have an earlier assignment from ${toDay(previous.start_date)}. Start after it.`);
    }

    await this.schedule.checkOverlap(row.company_id, (rules) =>
      rules.map((r) => {
        if (r.id === id) return this.proposed(id, row.slot, r.target_type, r.target_id, dto, start, end);
        return previous && r.id === previous.id && start !== oldStart ? { ...r, end_date: addDays(start, -1) } : r;
      }),
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      if (previous && start !== oldStart) {
        await tx.shiftAssignment.update({ where: { id: previous.id }, data: { end_date: fromDay(addDays(start, -1)) } });
      }
      return tx.shiftAssignment.update({
        where: { id },
        data: { ...this.work(dto), start_date: fromDay(start), end_date: end ? fromDay(end) : null },
      });
    });
    await this.schedule.regenerate(row.company_id);
    return updated;
  }

  /** The assignment as it would be, for the overlap check. */
  private proposed(id: string, slot: number, target_type: string, target_id: string | null, dto: AssignmentDto, start: string, end: string | null): Rule {
    const work = this.work(dto);
    return {
      ...work,
      id,
      slot,
      target_type: target_type as Rule['target_type'],
      target_id,
      rotation_days: this.rotationDays.get(work.rotation_id ?? '') ?? null,
      start_date: start,
      end_date: end,
    };
  }

  /** The chosen shift or rotation must be usable by this company. */
  private async checkWork(dto: AssignmentDto) {
    const { company_id } = dto;
    if (!!dto.template_id === !!dto.rotation_id) throw new BadRequestException('Choose either a shift or a rotation.');
    if (dto.template_id) {
      if (!dto.weekdays?.length) throw new BadRequestException('Choose the working days.');
      const template = await this.prisma.shiftTemplate.findFirst({ where: { id: dto.template_id, company_id, is_active: true, removed_at: null } });
      if (!template) throw new BadRequestException('Shift not found or inactive.');
    } else {
      const rotation = await this.prisma.rotationPattern.findFirst({ where: { id: dto.rotation_id, company_id, is_active: true } });
      if (!rotation) throw new BadRequestException('Rotation not found or inactive.');
      this.rotationDays.set(rotation.id, rotation.days);
      if ((dto.anchor_day ?? 1) > rotation.days.length) throw new BadRequestException(`This rotation has ${rotation.days.length} days.`);
    }
  }

  private work(dto: AssignmentDto) {
    return {
      template_id: dto.template_id || null,
      rotation_id: dto.rotation_id || null,
      weekdays: dto.template_id ? [...new Set(dto.weekdays)] : [],
      anchor_day: dto.rotation_id ? (dto.anchor_day ?? 1) : 1,
      works_on_holidays: dto.works_on_holidays ?? false,
    };
  }

  /** Days already worked keep their shift; only today's empty days and later ones change. */
  async remove(id: string) {
    const row = await this.prisma.shiftAssignment.findFirst({ where: { id } });
    if (!row) throw new NotFoundException('Assignment not found');
    await this.prisma.shiftAssignment.delete({ where: { id } });
    // One that had not started yet leaves nothing behind for today either.
    await this.prisma.scheduledShift.deleteMany({
      where: { company_id: row.company_id, assignment_id: id, date: { gte: fromDay(today()) }, changed: false },
    });
    await this.schedule.regenerate(row.company_id);
    return { removed: true };
  }

  private async checkTarget(companyId: string, type: string, id: string | null) {
    if (type === 'COMPANY') return;
    const where = { id, company_id: companyId };
    const found =
      type === 'EMPLOYEE'
        ? await this.prisma.employee.findFirst({ where })
        : type === 'DEPARTMENT'
          ? await this.prisma.department.findFirst({ where })
          : await this.prisma.location.findFirst({ where });
    if (!id || !found) throw new BadRequestException('Choose who the shift is for.');
  }
}
