import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateSkillDto } from './dto/skill.dto';
import { visibleOwnerIds } from '@/common/company-scope';

@Injectable()
export class SkillService {
  constructor(private prisma: PrismaService) {}

  private async assertOrg(organizationId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
  }

  private async assertUniqueCode(organizationId: string, code: string, exceptId?: string) {
    const existing = await this.prisma.skill.findFirst({
      where: { organization_id: organizationId, code: code.trim(), ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    });
    if (existing) throw new BadRequestException(`A skill with code "${code.trim()}" already exists`);
  }

  private async validate(organizationId: string, dto: CreateSkillDto, id?: string) {
    if (dto.company_id) {
      const company = await this.prisma.company.findFirst({
        where: { id: dto.company_id, organization_id: organizationId },
      });
      if (!company) throw new BadRequestException('Company does not belong to this organization');
    }
    if (dto.proficiency_levels.length !== dto.proficiency_scale) {
      throw new BadRequestException(`Proficiency scale is ${dto.proficiency_scale} levels but ${dto.proficiency_levels.length} were given`);
    }
    if (dto.related_skill_id) {
      if (dto.related_skill_id === id) throw new BadRequestException('A skill cannot be related to itself');
      const rel = await this.prisma.skill.findFirst({ where: { id: dto.related_skill_id, organization_id: organizationId } });
      if (!rel) throw new BadRequestException('Related skill not found');
    }
    await this.assertUniqueCode(organizationId, dto.skill_code, id);
  }

  private data(dto: CreateSkillDto) {
    return {
      company_id: dto.company_id || null,
      code: dto.skill_code.trim(),
      name: dto.name.trim(),
      skill_type: dto.skill_type,
      category: dto.category.trim(),
      description: dto.description.trim(),
      keywords: dto.keywords?.trim() || null,
      skill_family: dto.skill_family?.trim() || null,
      subcategory: dto.subcategory?.trim() || null,
      related_skill_id: dto.related_skill_id || null,
      skill_owner: dto.skill_owner?.trim() || null,
      proficiency_scale: dto.proficiency_scale,
      proficiency_levels: JSON.stringify(
        dto.proficiency_levels.map((l, i) => ({ level: i + 1, name: l.name.trim(), description: l.description?.trim() || '' })),
      ),
      is_mandatory: !!dto.is_mandatory,
      required_for_recruitment: !!dto.required_for_recruitment,
      certification_required: !!dto.certification_required,
      periodic_reassessment: !!dto.periodic_reassessment,
      assessment_method: dto.assessment_method || null,
      review_frequency: dto.review_frequency || null,
      status: dto.status || 'Active',
      effective_from: dto.effective_from ? new Date(dto.effective_from) : null,
      is_critical: !!dto.is_critical,
    };
  }

  private out<T extends { proficiency_levels: string }>(skill: T) {
    let levels: unknown = [];
    try {
      levels = JSON.parse(skill.proficiency_levels);
    } catch {
      /* keep empty */
    }
    return { ...skill, proficiency_levels: levels };
  }

  /** With companyId: skills owned by that company or any of its ancestors (legacy org-wide skills included). */
  async findAll(organizationId: string, companyId?: string) {
    await this.assertOrg(organizationId);
    let scope = {};
    if (companyId) {
      const companies = await this.prisma.company.findMany({
        where: { organization_id: organizationId },
        select: { id: true, parent_company_id: true },
      });
      scope = { OR: [{ company_id: null }, { company_id: { in: visibleOwnerIds(companies, companyId) } }] };
    }
    const rows = await this.prisma.skill.findMany({
      where: { organization_id: organizationId, ...scope },
      include: {
        related_skill: { select: { id: true, name: true, code: true } },
        company: { select: { id: true, name: true, code: true } },
      },
      orderBy: { created_at: 'desc' },
    });
    return rows.map((r) => this.out(r));
  }

  async create(organizationId: string, dto: CreateSkillDto) {
    await this.assertOrg(organizationId);
    await this.validate(organizationId, dto);
    const row = await this.prisma.skill.create({ data: { organization_id: organizationId, ...this.data(dto) } });
    return this.out(row);
  }

  async update(organizationId: string, id: string, dto: CreateSkillDto) {
    const existing = await this.prisma.skill.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Skill not found');
    await this.validate(organizationId, dto, id);
    const row = await this.prisma.skill.update({ where: { id }, data: this.data(dto) });
    return this.out(row);
  }

  async remove(organizationId: string, id: string) {
    const existing = await this.prisma.skill.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Skill not found');
    await this.prisma.skill.delete({ where: { id } });
    return { success: true };
  }
}
