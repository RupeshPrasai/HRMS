import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { BreakPolicyDto, BreakRuleDto } from './dto';
import { ScheduleService } from './schedule.service';
import { checkShift, ShiftShape } from './shift-time';

const include = {
  rules: { orderBy: { sort_order: 'asc' as const } },
  _count: { select: { templates: { where: { removed_at: null } } } },
};

@Injectable()
export class BreakPolicyService {
  constructor(private prisma: PrismaService, private schedule: ScheduleService) {}

  list(companyId: string) {
    if (!companyId) throw new BadRequestException('companyId is required');
    return this.prisma.breakPolicy.findMany({ where: { company_id: companyId, removed_at: null }, include, orderBy: { name: 'asc' } });
  }

  async create(dto: BreakPolicyDto) {
    await this.validate(dto);
    return this.prisma.breakPolicy.create({
      data: {
        company_id: dto.company_id,
        name: dto.name.trim(),
        is_active: dto.is_active ?? true,
        rules: { create: dto.rules.map((r, i) => this.fields(r, i)) },
      },
      include,
    });
  }

  async update(id: string, dto: BreakPolicyDto) {
    const policy = await this.prisma.breakPolicy.findFirst({
      where: { id, removed_at: null },
      include: { rules: true, templates: { where: { removed_at: null }, include: { breaks: true } } },
    });
    if (!policy) throw new NotFoundException('Break policy not found');
    await this.validate({ ...dto, company_id: policy.company_id }, id);

    const kept = new Set(dto.rules.map((r) => r.id).filter(Boolean));
    if ([...kept].some((ruleId) => !policy.rules.some((r) => r.id === ruleId))) {
      throw new BadRequestException('A break does not belong to this policy.');
    }

    // Shifts already using the policy must still be valid after the change.
    const next = dto.rules.map((r, i) => ({ ...this.fields(r, i), id: r.id ?? `new-${i}` }));
    for (const template of policy.templates) {
      const removed = template.breaks.find((b) => !kept.has(b.rule_id));
      const problem = removed
        ? 'it uses a break you removed.'
        : checkShift(template as ShiftShape, template.breaks, next).errors[0];
      if (problem && template.is_active) {
        throw new BadRequestException(`Change the shift "${template.name}" first: ${problem}`);
      }
    }

    const removedIds = policy.rules.filter((r) => !kept.has(r.id)).map((r) => r.id);
    await this.prisma.$transaction([
      // Only switched-off or deleted shifts can still point at a removed break.
      this.prisma.shiftTemplateBreak.deleteMany({ where: { rule_id: { in: removedIds } } }),
      this.prisma.breakRule.deleteMany({ where: { id: { in: removedIds } } }),
      ...dto.rules.map((r, i) =>
        r.id
          ? this.prisma.breakRule.update({ where: { id: r.id }, data: this.fields(r, i) })
          : this.prisma.breakRule.create({ data: { policy_id: id, ...this.fields(r, i) } }),
      ),
      this.prisma.breakPolicy.update({
        where: { id },
        data: { name: dto.name.trim(), is_active: dto.is_active ?? policy.is_active, version: { increment: 1 } },
      }),
    ]);
    await this.schedule.regenerate(policy.company_id);
    return this.prisma.breakPolicy.findFirst({ where: { id }, include });
  }

  /** Soft delete: the policy and its breaks are kept, so anything already recorded stays readable. */
  async remove(id: string) {
    const policy = await this.prisma.breakPolicy.findFirst({
      where: { id, removed_at: null },
      include: { templates: { where: { removed_at: null }, select: { name: true }, orderBy: { name: 'asc' } } },
    });
    if (!policy) throw new NotFoundException('Break policy not found');
    if (policy.templates.length) {
      const names = policy.templates.map((t) => `"${t.name}"`).join(', ');
      throw new BadRequestException(`This policy is used by ${names}. Choose another break policy there first.`);
    }
    await this.prisma.breakPolicy.update({ where: { id }, data: { removed_at: new Date() } });
    return { id };
  }

  private async validate(dto: BreakPolicyDto, id?: string) {
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Enter a policy name.');
    const same = await this.prisma.breakPolicy.findFirst({
      where: { company_id: dto.company_id, removed_at: null, name: { equals: name, mode: 'insensitive' }, NOT: id ? { id } : undefined },
    });
    if (same) throw new BadRequestException(`There is already a break policy called "${name}".`);

    for (const rule of dto.rules) {
      if (!rule.name.trim()) throw new BadRequestException('Every break needs a name.');
      if (rule.after_to_minutes < rule.after_from_minutes) {
        throw new BadRequestException(`${rule.name}: the latest start is before the earliest start.`);
      }
      if (rule.max_minutes < rule.min_minutes) {
        throw new BadRequestException(`${rule.name}: the longest length is shorter than the shortest.`);
      }
    }
  }

  private fields(rule: BreakRuleDto, sort_order: number) {
    return {
      name: rule.name.trim(),
      paid: rule.paid,
      mandatory: rule.mandatory,
      after_from_minutes: rule.after_from_minutes,
      after_to_minutes: rule.after_to_minutes,
      min_minutes: rule.min_minutes,
      max_minutes: rule.max_minutes,
      required_after_minutes: rule.required_after_minutes ?? null,
      auto_deduct: rule.paid ? false : (rule.auto_deduct ?? true),
      sort_order,
    };
  }
}
