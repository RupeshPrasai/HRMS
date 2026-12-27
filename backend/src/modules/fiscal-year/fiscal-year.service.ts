import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateFiscalYearDto, FiscalYearMonthDto } from './dto/fiscal-year.dto';

@Injectable()
export class FiscalYearService {
  constructor(private prisma: PrismaService) {}

  private validate(dto: CreateFiscalYearDto) {
    const start = new Date(dto.start_date);
    const end = new Date(dto.end_date);
    if (end <= start) {
      throw new BadRequestException('Fiscal year end date must be after the start date');
    }
    if (new Date(dto.applicable_to) < new Date(dto.applicable_from)) {
      throw new BadRequestException('"Applicable To" must not be before "Applicable From"');
    }
    for (const m of dto.months || []) {
      if (new Date(m.end_date) < new Date(m.start_date)) {
        throw new BadRequestException(`Month "${m.display_name}": end date is before its start date`);
      }
    }
  }

  private data(dto: CreateFiscalYearDto) {
    return {
      name: dto.name.trim(),
      start_date: new Date(dto.start_date),
      end_date: new Date(dto.end_date),
      applicable_from: new Date(dto.applicable_from),
      applicable_to: new Date(dto.applicable_to),
      category: dto.category || 'Global',
    };
  }

  private months(months: FiscalYearMonthDto[] = []) {
    return months.map((m) => ({
      month_no: m.month_no,
      display_name: m.display_name.trim(),
      start_date: new Date(m.start_date),
      end_date: new Date(m.end_date),
    }));
  }

  private async assertOrg(organizationId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
  }

  private async assertUniqueName(organizationId: string, name: string, exceptId?: string) {
    const existing = await this.prisma.fiscalYear.findFirst({
      where: { organization_id: organizationId, name: name.trim(), ...(exceptId ? { NOT: { id: exceptId } } : {}) },
    });
    if (existing) {
      throw new BadRequestException(`A fiscal year named "${name.trim()}" already exists`);
    }
  }

  async findAll(organizationId: string) {
    await this.assertOrg(organizationId);
    return this.prisma.fiscalYear.findMany({
      where: { organization_id: organizationId },
      include: { months: { orderBy: { month_no: 'asc' } } },
      orderBy: { start_date: 'desc' },
    });
  }

  async create(organizationId: string, dto: CreateFiscalYearDto) {
    await this.assertOrg(organizationId);
    this.validate(dto);
    await this.assertUniqueName(organizationId, dto.name);
    return this.prisma.fiscalYear.create({
      data: {
        organization_id: organizationId,
        ...this.data(dto),
        months: { create: this.months(dto.months) },
      },
      include: { months: { orderBy: { month_no: 'asc' } } },
    });
  }

  async update(organizationId: string, id: string, dto: CreateFiscalYearDto) {
    const existing = await this.prisma.fiscalYear.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Fiscal year not found');
    this.validate(dto);
    await this.assertUniqueName(organizationId, dto.name, id);
    return this.prisma.$transaction(async (tx) => {
      await tx.fiscalYearMonth.deleteMany({ where: { fiscal_year_id: id } });
      return tx.fiscalYear.update({
        where: { id },
        data: { ...this.data(dto), months: { create: this.months(dto.months) } },
        include: { months: { orderBy: { month_no: 'asc' } } },
      });
    });
  }

  async remove(organizationId: string, id: string) {
    const existing = await this.prisma.fiscalYear.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Fiscal year not found');
    await this.prisma.fiscalYear.delete({ where: { id } });
    return { success: true };
  }
}
