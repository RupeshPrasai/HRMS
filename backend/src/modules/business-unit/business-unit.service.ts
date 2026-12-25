import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateBusinessUnitDto, UpdateBusinessUnitDto } from './dto';

@Injectable()
export class BusinessUnitService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { companyId?: string; status?: string }) {
    return this.prisma.businessUnit.findMany({
      where: {
        ...(filters.companyId && { company_id: filters.companyId }),
        ...(filters.status && { status: filters.status }),
      },
      include: { divisions: true },
      orderBy: { created_at: 'desc' },
    });
  }

  async findOne(id: string) {
    const unit = await this.prisma.businessUnit.findUnique({
      where: { id },
      include: { divisions: true },
    });

    if (!unit) {
      throw new NotFoundException(`Business Unit ${id} not found`);
    }

    return unit;
  }

  async create(dto: CreateBusinessUnitDto) {
    return this.prisma.businessUnit.create({
      data: {
        company_id: dto.company_id,
        code: dto.code,
        name: dto.name,
        description: dto.description,
      },
      include: { divisions: true },
    });
  }

  async update(id: string, dto: UpdateBusinessUnitDto) {
    await this.findOne(id);

    return this.prisma.businessUnit.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.status && { status: dto.status }),
      },
      include: { divisions: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.businessUnit.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });
  }
}
