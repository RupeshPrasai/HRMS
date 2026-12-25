import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateLocationDto, UpdateLocationDto } from './dto';

@Injectable()
export class LocationService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { companyId?: string; status?: string }) {
    return this.prisma.location.findMany({
      where: {
        ...(filters.companyId && { company_id: filters.companyId }),
        ...(filters.status && { status: filters.status }),
      },
      orderBy: { created_at: 'desc' },
    });
  }

  async findOne(id: string) {
    const location = await this.prisma.location.findUnique({
      where: { id },
    });

    if (!location) {
      throw new NotFoundException(`Location ${id} not found`);
    }

    return location;
  }

  async create(dto: CreateLocationDto) {
    return this.prisma.location.create({
      data: {
        company_id: dto.company_id,
        code: dto.code,
        name: dto.name,
        location_type: dto.location_type || 'BRANCH',
        country: dto.country || '',
        city: dto.city || '',
        state: dto.state,
        district: dto.district,
        street_address: dto.street_address,
        postal_code: dto.postal_code,
        latitude: dto.latitude,
        longitude: dto.longitude,
        time_zone: dto.timezone || 'UTC',
        email: dto.email,
        phone: dto.phone,
        contact_person_id: dto.contact_person_id,
        location_manager_id: dto.location_manager_id,
        cost_center_id: dto.cost_center_id,
        effective_start: dto.effective_start_date ? new Date(dto.effective_start_date) : new Date(),
        effective_end: dto.effective_end_date ? new Date(dto.effective_end_date) : undefined,
        status: 'ACTIVE',
      },
    });
  }

  async update(id: string, dto: UpdateLocationDto) {
    await this.findOne(id);

    return this.prisma.location.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.state && { state: dto.state }),
        ...(dto.street_address && { street_address: dto.street_address }),
        ...(dto.postal_code && { postal_code: dto.postal_code }),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.location.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });
  }
}
