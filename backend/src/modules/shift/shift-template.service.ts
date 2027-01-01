import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { ShiftTemplateDto } from './dto';
import { fromDay } from '../holiday/holiday-dates';
import { ScheduleService, today } from './schedule.service';
import { checkShift, ShiftShape } from './shift-time';

const include = {
  break_policy: { include: { rules: true } },
  breaks: { orderBy: { after_minutes: 'asc' as const } },
};

@Injectable()
export class ShiftTemplateService {
  constructor(private prisma: PrismaService, private schedule: ScheduleService) {}

  async list(companyId: string) {
    if (!companyId) throw new BadRequestException('companyId is required');
    const rows = await this.prisma.shiftTemplate.findMany({ where: { company_id: companyId, removed_at: null }, include, orderBy: { name: 'asc' } });
    return rows.map((row) => this.present(row));
  }

  /** Totals and problems of a shift that is still being typed. */
  async check(dto: ShiftTemplateDto) {
    return checkShift(dto, dto.breaks, await this.rules(dto));
  }

  async create(dto: ShiftTemplateDto) {
    await this.validate(dto);
    const row = await this.prisma.shiftTemplate.create({
      data: { company_id: dto.company_id, ...this.fields(dto), breaks: { create: this.breaks(dto) } },
      include,
    });
    return this.present(row);
  }

  async update(id: string, dto: ShiftTemplateDto) {
    const current = await this.prisma.shiftTemplate.findFirst({ where: { id, removed_at: null } });
    if (!current) throw new NotFoundException('Shift template not found');
    const next = { ...dto, company_id: current.company_id };
    await this.validate(next, id);
    if (next.is_active === false) await this.checkNotInUse(current.company_id, id);
    const row = await this.prisma.shiftTemplate.update({
      where: { id },
      data: {
        ...this.fields(next),
        version: { increment: 1 },
        breaks: { deleteMany: {}, create: this.breaks(next) },
      },
      include,
    });
    await this.schedule.regenerate(current.company_id);
    return this.present(row);
  }

  /** Switches a shift on or off from the list. */
  async setActive(id: string, active: boolean) {
    const current = await this.prisma.shiftTemplate.findFirst({ where: { id, removed_at: null }, include });
    if (!current) throw new NotFoundException('Shift template not found');
    if (active) {
      // Its break policy may have changed while it was off.
      const errors = checkShift(current as ShiftShape, current.breaks, current.break_policy?.rules ?? []).errors;
      if (errors.length) throw new BadRequestException(`Edit this shift first: ${errors.join(' ')}`);
    } else {
      await this.checkNotInUse(current.company_id, id);
    }
    await this.prisma.shiftTemplate.update({ where: { id }, data: { is_active: active } });
    await this.schedule.regenerate(current.company_id);
    return { id, is_active: active };
  }

  /** Soft delete: the row is kept, so past assignments and worked days stay readable. */
  async remove(id: string) {
    const current = await this.prisma.shiftTemplate.findFirst({ where: { id, removed_at: null } });
    if (!current) throw new NotFoundException('Shift template not found');
    await this.checkNotInUse(current.company_id, id);
    await this.prisma.shiftTemplate.update({ where: { id }, data: { removed_at: new Date() } });
    return { id };
  }

  private async checkNotInUse(companyId: string, id: string) {
    const assigned = await this.prisma.shiftAssignment.count({
      where: { template_id: id, OR: [{ end_date: null }, { end_date: { gte: fromDay(today()) } }] },
    });
    // A switched-off rotation still counts while someone is assigned to it.
    const rotating = await this.prisma.rotationPattern.count({
      where: {
        company_id: companyId,
        days: { has: id },
        OR: [{ is_active: true }, { assignments: { some: { OR: [{ end_date: null }, { end_date: { gte: fromDay(today()) } }] } } }],
      },
    });
    if (assigned || rotating) throw new BadRequestException('This shift is assigned or in a rotation. Remove it there first.');
  }

  private present(row: any) {
    const { break_policy, ...template } = row;
    const result = checkShift(row as ShiftShape, row.breaks, break_policy?.rules ?? []);
    return {
      ...template,
      break_policy_name: break_policy?.name ?? null,
      breaks: row.breaks.map((b) => {
        const rule = break_policy?.rules.find((r) => r.id === b.rule_id);
        return { rule_id: b.rule_id, after_minutes: b.after_minutes, length_minutes: b.length_minutes, name: rule?.name, paid: rule?.paid };
      }),
      summary: result,
    };
  }

  /** The breaks of the chosen policy, which must belong to the same company. */
  private async rules(dto: ShiftTemplateDto) {
    if (!dto.break_policy_id) return [];
    const policy = await this.prisma.breakPolicy.findFirst({
      where: { id: dto.break_policy_id, company_id: dto.company_id, removed_at: null },
      include: { rules: true },
    });
    if (!policy) throw new BadRequestException('Break policy not found for this company.');
    return policy.rules;
  }

  private async validate(dto: ShiftTemplateDto, id?: string) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Enter a shift name.');
    const same = await this.prisma.shiftTemplate.findFirst({
      where: { company_id: dto.company_id, removed_at: null, name: { equals: name, mode: 'insensitive' }, NOT: id ? { id } : undefined },
    });
    if (same) throw new BadRequestException(`There is already a shift called "${name}".`);
    const { errors } = await this.check(dto);
    if (errors.length) throw new BadRequestException(errors.join(' '));
  }

  private fields(dto: ShiftTemplateDto) {
    const split = dto.type === 'SPLIT';
    return {
      name: dto.name.trim(),
      type: dto.type,
      start_time: dto.start_time,
      end_time: dto.end_time,
      second_start_time: split ? dto.second_start_time : null,
      second_end_time: split ? dto.second_end_time : null,
      min_work_minutes: dto.type === 'FLEXIBLE' ? dto.min_work_minutes : null,
      break_policy_id: dto.break_policy_id || null,
      early_start_minutes: dto.early_start_minutes ?? null,
      late_after_minutes: dto.late_after_minutes ?? null,
      left_early_minutes: dto.left_early_minutes ?? null,
      stayed_late_minutes: dto.stayed_late_minutes ?? null,
      is_active: dto.is_active ?? true,
      color: dto.color || null,
    };
  }

  private breaks(dto: ShiftTemplateDto) {
    return dto.breaks.map(({ rule_id, after_minutes, length_minutes }) => ({ rule_id, after_minutes, length_minutes }));
  }
}
