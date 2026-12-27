import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateJobProfileDto } from './dto/job-profile.dto';

const include = {
  skills: { include: { skill: { select: { id: true, name: true, code: true, proficiency_scale: true } } } },
};

@Injectable()
export class JobProfileService {
  constructor(private prisma: PrismaService) {}

  private async assertOrg(organizationId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
  }

  private async validate(organizationId: string, dto: CreateJobProfileDto, id?: string) {
    if (dto.min_experience != null && dto.max_experience != null && dto.max_experience < dto.min_experience) {
      throw new BadRequestException('Maximum experience must not be less than minimum experience');
    }
    if (dto.salary_min != null && dto.salary_max != null && dto.salary_max < dto.salary_min) {
      throw new BadRequestException('Maximum salary must not be less than minimum salary');
    }
    if (dto.effective_from && dto.effective_to && new Date(dto.effective_to) < new Date(dto.effective_from)) {
      throw new BadRequestException('Effective To must not be before Effective From');
    }
    const existing = await this.prisma.jobProfile.findFirst({
      where: { organization_id: organizationId, code: dto.profile_code.trim(), ...(id ? { NOT: { id } } : {}) },
    });
    if (existing) throw new BadRequestException(`A job profile with code "${dto.profile_code.trim()}" already exists`);

    const ids = (dto.skills || []).map((s) => s.skill_id);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('A skill is listed more than once');
    if (ids.length) {
      const found = await this.prisma.skill.findMany({
        where: { id: { in: ids }, organization_id: organizationId },
        select: { id: true, name: true, proficiency_scale: true },
      });
      if (found.length !== ids.length) throw new BadRequestException('One or more skills were not found');
      for (const s of dto.skills!) {
        const sk = found.find((f) => f.id === s.skill_id)!;
        if (s.required_level > sk.proficiency_scale) {
          throw new BadRequestException(`Required level for "${sk.name}" exceeds its ${sk.proficiency_scale}-level scale`);
        }
      }
    }
  }

  private data(dto: CreateJobProfileDto) {
    return {
      code: dto.profile_code.trim(),
      title: dto.title.trim(),
      job_family: dto.job_family?.trim() || null,
      job_level: dto.job_level?.trim() || null,
      employment_type: dto.employment_type || 'Full-time',
      summary: dto.summary.trim(),
      responsibilities: dto.responsibilities?.trim() || null,
      qualifications: dto.qualifications?.trim() || null,
      min_experience: dto.min_experience ?? null,
      max_experience: dto.max_experience ?? null,
      reports_to: dto.reports_to?.trim() || null,
      status: dto.status || 'Active',
      effective_from: dto.effective_from ? new Date(dto.effective_from) : null,
      effective_to: dto.effective_to ? new Date(dto.effective_to) : null,
      job_purpose: dto.job_purpose?.trim() || null,
      job_category: dto.job_category?.trim() || null,
      decision_authority: dto.decision_authority?.trim() || null,
      has_direct_reports: dto.has_direct_reports ?? false,
      kpis: dto.kpis?.trim() || null,
      min_education: dto.min_education?.trim() || null,
      field_of_study: dto.field_of_study?.trim() || null,
      certifications: dto.certifications?.trim() || null,
      job_grade: dto.job_grade?.trim() || null,
      career_track: dto.career_track?.trim() || null,
      salary_min: dto.salary_min ?? null,
      salary_max: dto.salary_max ?? null,
      previous_profile: dto.previous_profile?.trim() || null,
      next_profile: dto.next_profile?.trim() || null,
      allow_inheritance: dto.allow_inheritance ?? true,
      require_approval: dto.require_approval ?? true,
      competencies: dto.competencies?.length ? JSON.stringify(dto.competencies) : null,
      business_units: dto.business_units?.length ? JSON.stringify(dto.business_units) : null,
      locations: dto.locations?.length ? JSON.stringify(dto.locations) : null,
    };
  }

  private skills(dto: CreateJobProfileDto) {
    return (dto.skills || []).map((s) => ({
      skill_id: s.skill_id,
      required_level: s.required_level,
      is_mandatory: s.is_mandatory !== false,
    }));
  }

  async findAll(organizationId: string) {
    await this.assertOrg(organizationId);
    return this.prisma.jobProfile.findMany({
      where: { organization_id: organizationId },
      include,
      orderBy: { created_at: 'desc' },
    });
  }

  async create(organizationId: string, dto: CreateJobProfileDto) {
    await this.assertOrg(organizationId);
    await this.validate(organizationId, dto);
    return this.prisma.jobProfile.create({
      data: { organization_id: organizationId, ...this.data(dto), skills: { create: this.skills(dto) } },
      include,
    });
  }

  async update(organizationId: string, id: string, dto: CreateJobProfileDto) {
    const existing = await this.prisma.jobProfile.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Job profile not found');
    await this.validate(organizationId, dto, id);
    return this.prisma.$transaction(async (tx) => {
      await tx.jobProfileSkill.deleteMany({ where: { job_profile_id: id } });
      return tx.jobProfile.update({
        where: { id },
        data: { ...this.data(dto), skills: { create: this.skills(dto) } },
        include,
      });
    });
  }

  async remove(organizationId: string, id: string) {
    const existing = await this.prisma.jobProfile.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Job profile not found');
    await this.prisma.jobProfile.delete({ where: { id } });
    return { success: true };
  }
}
