import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateJobFamilyDto } from './dto/job-family.dto';

@Injectable()
export class JobFamilyService {
  constructor(private prisma: PrismaService) {}

  private async assertOrg(organizationId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
  }

  private async assertUniqueCode(organizationId: string, code: string, exceptId?: string) {
    const existing = await this.prisma.jobFamily.findFirst({
      where: { 
        code: code.trim(),
        ...(exceptId ? { NOT: { id: exceptId } } : {})
      },
    });
    if (existing) {
      throw new BadRequestException(`A job family with code "${code.trim()}" already exists`);
    }
  }

  private data(dto: CreateJobFamilyDto) {
    return {
      code: dto.code.trim(),
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      company_id: dto.company_id || null,
    };
  }

  async findAll(organizationId: string, companyId?: string) {
    await this.assertOrg(organizationId);
    return this.prisma.jobFamily.findMany({
      where: companyId ? { company_id: companyId } : {},
      orderBy: { created_at: 'desc' },
    });
  }

  async create(organizationId: string, dto: CreateJobFamilyDto) {
    await this.assertOrg(organizationId);
    await this.assertUniqueCode(organizationId, dto.code);
    return this.prisma.jobFamily.create({
      data: this.data(dto),
    });
  }

  async update(organizationId: string, id: string, dto: CreateJobFamilyDto) {
    const existing = await this.prisma.jobFamily.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Job family not found');
    await this.assertUniqueCode(organizationId, dto.code, id);
    return this.prisma.jobFamily.update({
      where: { id },
      data: this.data(dto),
    });
  }

  async remove(organizationId: string, id: string) {
    const existing = await this.prisma.jobFamily.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Job family not found');
    await this.prisma.jobFamily.delete({ where: { id } });
    return { success: true };
  }
}
