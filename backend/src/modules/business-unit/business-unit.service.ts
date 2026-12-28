import { runUnscoped } from '@/common/request-context';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateBusinessUnitDto, UpdateBusinessUnitDto } from './dto';

type CompanyNode = { id: string; parent_company_id: string | null };

interface Resolved {
  name: string;
  code: string;
  description: string | null;
  scope_type: 'ORGANIZATION' | 'COMPANY';
  company_id: string | null;
  parent_id: string | null;
  head_id: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
  effective_start: Date;
  effective_end: Date | null;
  status: string;
}

const blank = (v?: string | null) => (v && v.trim() ? v.trim() : null);

@Injectable()
export class BusinessUnitService {
  constructor(private prisma: PrismaService) {}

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

  /** Ids of a company and all its subsidiaries (any depth). */
  private subtree(companies: CompanyNode[], rootId: string): string[] {
    const ids = [rootId];
    for (let i = 0; i < ids.length; i++) {
      for (const c of companies) {
        if (c.parent_company_id === ids[i] && !ids.includes(c.id)) ids.push(c.id);
      }
    }
    return ids;
  }

  /** Companies a unit applies to: everything for ORGANIZATION, else the company + subsidiaries. */
  private applicableIds(
    companies: CompanyNode[],
    unit: { scope_type: string; company_id: string | null },
  ): string[] {
    if (unit.scope_type === 'ORGANIZATION' || !unit.company_id) return companies.map((c) => c.id);
    return this.subtree(companies, unit.company_id);
  }

  private include = {
    company: { select: { id: true, name: true, code: true } },
    parent: { select: { id: true, name: true, code: true } },
    head: { select: { id: true, first_name: true, last_name: true, email: true } },
  } as const;

  async findAll(organizationId: string, companyId?: string) {
    await this.assertOrg(organizationId);
    const companies = await this.companies(organizationId);
    const units = await this.prisma.businessUnit.findMany({
      where: { organization_id: organizationId },
      include: this.include,
      orderBy: [{ code: 'asc' }],
    });

    const visible = companyId
      ? units.filter((u) => this.applicableIds(companies, u).includes(companyId))
      : units;

    return visible.map((u) => ({
      ...u,
      applicable_company_ids: this.applicableIds(companies, u),
    }));
  }

  private async findOwned(organizationId: string, id: string) {
    const unit = await this.prisma.businessUnit.findFirst({
      where: { id, organization_id: organizationId },
    });
    if (!unit) throw new NotFoundException('Business Unit not found');
    return unit;
  }

  private async validate(organizationId: string, r: Resolved, selfId?: string) {
    if (!r.name) throw new BadRequestException('Business Unit Name is required');
    if (!r.code) throw new BadRequestException('Business Unit Code is required');
    if (isNaN(r.effective_start.getTime())) throw new BadRequestException('Effective Start Date is invalid');
    if (r.effective_end && r.effective_end < r.effective_start) {
      throw new BadRequestException('Effective End Date must not be before the Effective Start Date');
    }

    const clash = await this.prisma.businessUnit.findFirst({
      where: {
        organization_id: organizationId,
        code: r.code,
        ...(selfId ? { NOT: { id: selfId } } : {}),
      },
    });
    if (clash) throw new BadRequestException(`A business unit with code "${r.code}" already exists`);

    const companies = await this.companies(organizationId);
    if (r.scope_type === 'COMPANY') {
      if (!r.company_id || !companies.some((c) => c.id === r.company_id)) {
        throw new BadRequestException('Selected company does not belong to this organization');
      }
    }
    const applicable = this.applicableIds(companies, r);

    if (r.parent_id) {
      if (r.parent_id === selfId) throw new BadRequestException('A business unit cannot be its own parent');
      const parent = await this.prisma.businessUnit.findFirst({
        where: { id: r.parent_id, organization_id: organizationId },
      });
      if (!parent) throw new BadRequestException('Parent Business Unit not found');

      // No cycles: the parent must not be a descendant of this unit.
      if (selfId) {
        let cur: string | null = parent.parent_id;
        while (cur) {
          if (cur === selfId) throw new BadRequestException('Parent Business Unit would create a circular hierarchy');
          cur = (await this.prisma.businessUnit.findUnique({ where: { id: cur }, select: { parent_id: true } }))
            ?.parent_id ?? null;
        }
      }

      // A child can only apply where its parent applies.
      const parentApplicable = this.applicableIds(companies, parent);
      if (applicable.some((id) => !parentApplicable.includes(id))) {
        throw new BadRequestException(
          `Parent "${parent.name}" does not apply to every company this unit applies to`,
        );
      }
    }

    if (r.head_id) {
      const head = await this.prisma.employee.findUnique({
        where: { id: r.head_id },
        select: { company_id: true },
      });
      if (!head || !companies.some((c) => c.id === head.company_id)) {
        throw new BadRequestException('Head of Unit must be an employee of this organization');
      }
      if (!applicable.includes(head.company_id)) {
        throw new BadRequestException('Head of Unit must belong to a company this unit applies to');
      }
    }

    if (r.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.contact_email)) {
      throw new BadRequestException('Business Unit Contact Email is not a valid email address');
    }
  }

  private resolve(base: Record<string, any>, dto: Record<string, any>): Resolved {
    const pick = (k: string) => (k in dto && dto[k] !== undefined ? dto[k] : base[k]);
    const scope = pick('scope_type') as Resolved['scope_type'];
    return {
      name: (pick('name') ?? '').toString().trim(),
      code: (pick('code') ?? '').toString().trim().toUpperCase(),
      description: blank(pick('description')),
      scope_type: scope,
      company_id: scope === 'ORGANIZATION' ? null : blank(pick('company_id')),
      parent_id: blank(pick('parent_id')),
      head_id: blank(pick('head_id')),
      contact_email: blank(pick('contact_email')),
      contact_phone: blank(pick('contact_phone')),
      notes: blank(pick('notes')),
      effective_start: new Date(pick('effective_start')),
      effective_end: blank(pick('effective_end') as any) ? new Date(pick('effective_end')) : null,
      status: pick('status') ?? 'ACTIVE',
    };
  }

  async create(organizationId: string, dto: CreateBusinessUnitDto) {
    await this.assertOrg(organizationId);
    const data = this.resolve({}, dto);
    await this.validate(organizationId, data);
    return this.prisma.businessUnit.create({
      data: { ...data, organization_id: organizationId },
      include: this.include,
    });
  }

  async update(organizationId: string, id: string, dto: UpdateBusinessUnitDto) {
    const existing = await this.findOwned(organizationId, id);
    const data = this.resolve(existing, dto);
    await this.validate(organizationId, data, id);

    // Narrowing the scope must not strand child units that rely on this one.
    const companies = await this.companies(organizationId);
    const applicable = this.applicableIds(companies, data);
    const children = await this.prisma.businessUnit.findMany({ where: { parent_id: id } });
    const stranded = children.find((c) => this.applicableIds(companies, c).some((x) => !applicable.includes(x)));
    if (stranded) {
      throw new BadRequestException(
        `Child unit "${stranded.name}" applies to companies outside this unit's new scope`,
      );
    }

    const outside = await this.prisma.division.findFirst({
      where: { business_unit_id: id, company_id: { notIn: applicable } },
      include: { company: { select: { name: true } } },
    });
    if (outside) {
      throw new BadRequestException(
        `Division "${outside.name}" of ${outside.company.name} uses this unit, which would no longer apply to that company`,
      );
    }

    return this.prisma.businessUnit.update({ where: { id }, data, include: this.include });
  }

  async remove(organizationId: string, id: string) {
    await this.findOwned(organizationId, id);
    const [children, divisions] = await Promise.all([
      runUnscoped(() => this.prisma.businessUnit.count({ where: { parent_id: id } })),
      runUnscoped(() => this.prisma.division.count({ where: { business_unit_id: id } })),
    ]);
    if (children || divisions) {
      throw new BadRequestException(
        'This business unit has child units or divisions. Set it to Inactive instead of deleting it.',
      );
    }
    await this.prisma.businessUnit.delete({ where: { id } });
    return { deleted: true };
  }
}
