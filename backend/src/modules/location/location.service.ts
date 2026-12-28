import { runUnscoped } from '@/common/request-context';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateLocationDto, UpdateLocationDto } from './dto';
import { WEEK_DAYS } from './dto/create-location.dto';
import { visibleOwnerIds } from '@/common/company-scope';

type CompanyNode = { id: string; parent_company_id: string | null };

const blank = (v?: string | null) => (v && v.trim() ? v.trim() : null);

@Injectable()
export class LocationService {
  constructor(private prisma: PrismaService) {}

  private include = {
    company: { select: { id: true, name: true, code: true } },
    manager: { select: { id: true, first_name: true, last_name: true } },
  } as const;

  private async assertOrg(organizationId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
  }

  private companies(organizationId: string): Promise<CompanyNode[]> {
    return this.prisma.company.findMany({
      where: { organization_id: organizationId },
      select: { id: true, parent_company_id: true },
    });
  }

  private subtree(companies: CompanyNode[], rootId: string): string[] {
    const ids = [rootId];
    for (let i = 0; i < ids.length; i++) {
      for (const c of companies) {
        if (c.parent_company_id === ids[i] && !ids.includes(c.id)) ids.push(c.id);
      }
    }
    return ids;
  }

  async findAll(organizationId: string, companyId?: string) {
    await this.assertOrg(organizationId);
    const companies = await this.companies(organizationId);
    const rows = await this.prisma.location.findMany({
      where: {
        company: { organization_id: organizationId },
        ...(companyId ? { company_id: { in: visibleOwnerIds(companies, companyId) } } : {}),
      },
      include: this.include,
      orderBy: [{ code: 'asc' }],
    });
    return rows.map((l) => ({ ...l, working_days: l.working_days ? l.working_days.split(',') : [] }));
  }

  private async findOwned(organizationId: string, id: string) {
    const loc = await this.prisma.location.findFirst({
      where: { id, company: { organization_id: organizationId } },
    });
    if (!loc) throw new NotFoundException('Location not found');
    return loc;
  }

  private resolve(base: Record<string, any>, dto: Record<string, any>) {
    const pick = (k: string) => (k in dto && dto[k] !== undefined ? dto[k] : base[k]);
    const days = pick('working_days');
    const dayList: string[] = Array.isArray(days)
      ? days
      : typeof days === 'string' && days
      ? days.split(',')
      : [];
    const weekly = pick('weekly_hours');
    return {
      code: (pick('code') ?? '').toString().trim().toUpperCase(),
      name: (pick('name') ?? '').toString().trim(),
      description: blank(pick('description')),
      company_id: (pick('company_id') ?? '').toString(),
      location_group: blank(pick('location_group')),
      geo_zone: blank(pick('geo_zone')),
      location_type: pick('location_type') as string,
      location_manager_id: blank(pick('location_manager_id')),
      time_zone: (pick('time_zone') ?? '').toString().trim(),
      weekly_hours: weekly === null || weekly === undefined || weekly === '' ? null : Number(weekly),
      working_days: dayList.length ? WEEK_DAYS.filter((d) => dayList.includes(d)).join(',') : null,
      country: (pick('country') ?? '').toString().trim(),
      street_address: blank(pick('street_address')),
      address_line2: blank(pick('address_line2')),
      state: blank(pick('state')),
      district: blank(pick('district')),
      city: blank(pick('city')),
      ward_number: blank(pick('ward_number')),
      postal_code: blank(pick('postal_code')),
      email: blank(pick('email')),
      phone: blank(pick('phone')),
      notes: blank(pick('notes')),
      effective_start: new Date(pick('effective_start')),
      effective_end: blank(pick('effective_end')) ? new Date(pick('effective_end')) : null,
      status: (pick('status') ?? 'ACTIVE') as string,
    };
  }

  private async validate(organizationId: string, r: ReturnType<LocationService['resolve']>, selfId?: string) {
    if (!r.name) throw new BadRequestException('Location Name is required');
    if (!r.code) throw new BadRequestException('Location Code is required');
    if (!r.time_zone) throw new BadRequestException('Timezone is required');
    if (!r.country) throw new BadRequestException('Country / Region is required');
    if (!r.street_address) throw new BadRequestException('Address Line 1 is required');
    if (isNaN(r.effective_start.getTime())) throw new BadRequestException('Effective Start Date is invalid');
    if (r.effective_end && r.effective_end < r.effective_start) {
      throw new BadRequestException('Effective End Date must not be before the Effective Start Date');
    }
    if (r.weekly_hours !== null && (isNaN(r.weekly_hours) || r.weekly_hours < 0 || r.weekly_hours > 168)) {
      throw new BadRequestException('Standard Weekly Hours must be between 0 and 168');
    }
    try {
      new Intl.DateTimeFormat('en', { timeZone: r.time_zone });
    } catch {
      throw new BadRequestException(`"${r.time_zone}" is not a valid timezone`);
    }

    const companies = await this.companies(organizationId);
    if (!companies.some((c) => c.id === r.company_id)) {
      throw new BadRequestException('Legal Entity does not belong to this organization');
    }

    const clash = await this.prisma.location.findFirst({
      where: { company_id: r.company_id, code: r.code, ...(selfId ? { NOT: { id: selfId } } : {}) },
    });
    if (clash) throw new BadRequestException(`A location with code "${r.code}" already exists in this legal entity`);

    if (r.location_manager_id) {
      const emp = await this.prisma.employee.findUnique({
        where: { id: r.location_manager_id },
        select: { company_id: true },
      });
      if (!emp || emp.company_id !== r.company_id) {
        throw new BadRequestException('Location Manager must be an employee of the selected Legal Entity');
      }
    }

    if (r.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) {
      throw new BadRequestException('Official Email is not a valid email address');
    }
  }

  async create(organizationId: string, dto: CreateLocationDto) {
    await this.assertOrg(organizationId);
    const data = this.resolve({}, dto);
    await this.validate(organizationId, data);
    const row = await this.prisma.location.create({ data: data as any, include: this.include });
    return { ...row, working_days: data.working_days ? data.working_days.split(',') : [] };
  }

  async update(organizationId: string, id: string, dto: UpdateLocationDto) {
    const existing = await this.findOwned(organizationId, id);
    const data = this.resolve(existing, dto);
    await this.validate(organizationId, data, id);

    if (data.company_id !== existing.company_id) {
      const [branches, positions] = await Promise.all([
        runUnscoped(() => this.prisma.branch.count({ where: { location_id: id } })),
        runUnscoped(() => this.prisma.position.count({ where: { location_id: id } })),
      ]);
      if (branches || positions) {
        throw new BadRequestException(
          'Branches or positions use this location, so its Legal Entity cannot be changed.',
        );
      }
    }
    const row = await this.prisma.location.update({ where: { id }, data: data as any, include: this.include });
    return { ...row, working_days: data.working_days ? data.working_days.split(',') : [] };
  }

  async remove(organizationId: string, id: string) {
    await this.findOwned(organizationId, id);
    const [branches, positions] = await Promise.all([
      runUnscoped(() => this.prisma.branch.count({ where: { location_id: id } })),
      runUnscoped(() => this.prisma.position.count({ where: { location_id: id } })),
    ]);
    if (branches || positions) {
      throw new BadRequestException(
        'Branches or positions use this location. Set it to Inactive instead of deleting it.',
      );
    }
    await this.prisma.location.delete({ where: { id } });
    return { deleted: true };
  }
}
