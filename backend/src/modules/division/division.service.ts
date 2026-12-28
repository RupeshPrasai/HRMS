import { runUnscoped } from '@/common/request-context';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateDivisionDto, UpdateDivisionDto } from './dto';
import { visibleOwnerIds } from '@/common/company-scope';

type CompanyNode = { id: string; parent_company_id: string | null };

interface Resolved {
  name: string;
  code: string;
  description: string | null;
  company_id: string;
  business_unit_id: string;
  parent_id: string | null;
  head_id: string | null;
  budget_owner_id: string | null;
  division_type: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
  effective_start: Date;
  effective_end: Date | null;
  status: string;
}

const blank = (v?: string | null) => (v && v.trim() ? v.trim() : null);

@Injectable()
export class DivisionService {
  constructor(private prisma: PrismaService) {}

  private include = {
    company: { select: { id: true, name: true, code: true } },
    business_unit: { select: { id: true, name: true, code: true } },
    parent: { select: { id: true, name: true, code: true } },
    head: { select: { id: true, first_name: true, last_name: true } },
    budget_owner: { select: { id: true, first_name: true, last_name: true } },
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

  /** Companies a business unit applies to (all, or a company and its subsidiaries). */
  private unitCompanies(companies: CompanyNode[], unit: { scope_type: string; company_id: string | null }) {
    return unit.scope_type === 'ORGANIZATION' || !unit.company_id
      ? companies.map((c) => c.id)
      : this.subtree(companies, unit.company_id);
  }

  async findAll(organizationId: string, companyId?: string) {
    await this.assertOrg(organizationId);
    const companies = await this.companies(organizationId);
    return this.prisma.division.findMany({
      where: {
        company: { organization_id: organizationId },
        ...(companyId ? { company_id: { in: visibleOwnerIds(companies, companyId) } } : {}),
      },
      include: this.include,
      orderBy: [{ code: 'asc' }],
    });
  }

  private async findOwned(organizationId: string, id: string) {
    const division = await this.prisma.division.findFirst({
      where: { id, company: { organization_id: organizationId } },
    });
    if (!division) throw new NotFoundException('Division not found');
    return division;
  }

  private resolve(base: Record<string, any>, dto: Record<string, any>): Resolved {
    const pick = (k: string) => (k in dto && dto[k] !== undefined ? dto[k] : base[k]);
    return {
      name: (pick('name') ?? '').toString().trim(),
      code: (pick('code') ?? '').toString().trim().toUpperCase(),
      description: blank(pick('description')),
      company_id: (pick('company_id') ?? '').toString(),
      business_unit_id: (pick('business_unit_id') ?? '').toString(),
      parent_id: blank(pick('parent_id')),
      head_id: blank(pick('head_id')),
      budget_owner_id: blank(pick('budget_owner_id')),
      division_type: blank(pick('division_type')),
      contact_email: blank(pick('contact_email')),
      contact_phone: blank(pick('contact_phone')),
      notes: blank(pick('notes')),
      effective_start: new Date(pick('effective_start')),
      effective_end: blank(pick('effective_end')) ? new Date(pick('effective_end')) : null,
      status: pick('status') ?? 'ACTIVE',
    };
  }

  private async validate(organizationId: string, r: Resolved, selfId?: string) {
    if (!r.name) throw new BadRequestException('Division Name is required');
    if (!r.code) throw new BadRequestException('Division Code is required');
    if (isNaN(r.effective_start.getTime())) throw new BadRequestException('Effective Start Date is invalid');
    if (r.effective_end && r.effective_end < r.effective_start) {
      throw new BadRequestException('Effective End Date must not be before the Effective Start Date');
    }

    const companies = await this.companies(organizationId);
    if (!companies.some((c) => c.id === r.company_id)) {
      throw new BadRequestException('Legal Entity does not belong to this organization');
    }

    const clash = await this.prisma.division.findFirst({
      where: { company_id: r.company_id, code: r.code, ...(selfId ? { NOT: { id: selfId } } : {}) },
    });
    if (clash) throw new BadRequestException(`A division with code "${r.code}" already exists in this legal entity`);

    const unit = await this.prisma.businessUnit.findFirst({
      where: { id: r.business_unit_id, organization_id: organizationId },
    });
    if (!unit) throw new BadRequestException('Business Unit is required and must belong to this organization');
    if (!this.unitCompanies(companies, unit).includes(r.company_id)) {
      throw new BadRequestException(`Business Unit "${unit.name}" does not apply to the selected Legal Entity`);
    }

    if (r.parent_id) {
      if (r.parent_id === selfId) throw new BadRequestException('A division cannot be its own parent');
      const parent = await this.prisma.division.findUnique({ where: { id: r.parent_id } });
      if (!parent || parent.company_id !== r.company_id) {
        throw new BadRequestException('Parent Division must belong to the same Legal Entity');
      }
      if (parent.business_unit_id !== r.business_unit_id) {
        throw new BadRequestException('Parent Division must belong to the same Business Unit');
      }
      if (selfId) {
        let cur: string | null = parent.parent_id;
        while (cur) {
          if (cur === selfId) throw new BadRequestException('Parent Division would create a circular hierarchy');
          cur = (await this.prisma.division.findUnique({ where: { id: cur }, select: { parent_id: true } }))
            ?.parent_id ?? null;
        }
      }
    }

    for (const [label, id] of [
      ['Head of Division', r.head_id],
      ['Budget Owner', r.budget_owner_id],
    ] as const) {
      if (!id) continue;
      const emp = await this.prisma.employee.findUnique({ where: { id }, select: { company_id: true } });
      if (!emp || emp.company_id !== r.company_id) {
        throw new BadRequestException(`${label} must be an employee of the selected Legal Entity`);
      }
    }

    if (r.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.contact_email)) {
      throw new BadRequestException('Contact Email is not a valid email address');
    }
  }

  async create(organizationId: string, dto: CreateDivisionDto) {
    await this.assertOrg(organizationId);
    const data = this.resolve({}, dto);
    await this.validate(organizationId, data);
    return this.prisma.division.create({ data, include: this.include });
  }

  async update(organizationId: string, id: string, dto: UpdateDivisionDto) {
    const existing = await this.findOwned(organizationId, id);
    const data = this.resolve(existing, dto);
    await this.validate(organizationId, data, id);

    // Children must stay in the same company and business unit as their parent.
    if (data.company_id !== existing.company_id || data.business_unit_id !== existing.business_unit_id) {
      const child = await this.prisma.division.findFirst({ where: { parent_id: id } });
      if (child) {
        throw new BadRequestException(
          `Sub-division "${child.name}" depends on this division's Legal Entity and Business Unit. Move it first.`,
        );
      }
    }
    return this.prisma.division.update({ where: { id }, data, include: this.include });
  }

  async remove(organizationId: string, id: string) {
    await this.findOwned(organizationId, id);
    const [children, departments] = await Promise.all([
      runUnscoped(() => this.prisma.division.count({ where: { parent_id: id } })),
      runUnscoped(() => this.prisma.department.count({ where: { division_id: id } })),
    ]);
    if (children || departments) {
      throw new BadRequestException(
        'This division has sub-divisions or departments. Set it to Inactive instead of deleting it.',
      );
    }
    await this.prisma.division.delete({ where: { id } });
    return { deleted: true };
  }
}
