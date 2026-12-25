import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateDivisionDto, UpdateDivisionDto } from './dto';

@Injectable()
export class DivisionService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { companyId?: string; businessUnitId?: string; status?: string }) {
    return this.prisma.division.findMany({
      where: {
        ...(filters.companyId && { company_id: filters.companyId }),
        ...(filters.businessUnitId && { business_unit_id: filters.businessUnitId }),
        ...(filters.status && { status: filters.status }),
      },
      include: { business_unit: true, departments: true, sub_divisions: true },
      orderBy: { created_at: 'desc' },
    });
  }

  async findOne(id: string) {
    const division = await this.prisma.division.findUnique({
      where: { id },
      include: { business_unit: true, departments: true, sub_divisions: true },
    });

    if (!division) {
      throw new NotFoundException(`Division ${id} not found`);
    }

    return division;
  }

  async create(dto: CreateDivisionDto) {
    return this.prisma.division.create({
      data: {
        company_id: dto.company_id,
        business_unit_id: dto.business_unit_id,
        code: dto.code,
        name: dto.name,
        description: dto.description,
      },
      include: { business_unit: true, departments: true },
    });
  }

  async update(id: string, dto: UpdateDivisionDto) {
    await this.findOne(id);

    return this.prisma.division.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.head_id !== undefined && { head_id: dto.head_id }),
      },
      include: { business_unit: true, departments: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.division.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });
  }
}
