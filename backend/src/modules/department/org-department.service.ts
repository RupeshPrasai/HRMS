import { runUnscoped } from '@/common/request-context';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { OrgCreateDepartmentDto, OrgUpdateDepartmentDto } from './dto/org-department.dto';
import { visibleOwnerIds } from '@/common/company-scope';

type CompanyNode = { id: string; parent_company_id: string | null };

interface Resolved {
  name: string;
  code: string;
  description: string | null;
  company_id: string;
  division_id: string;
  parent_id: string | null;
  manager_id: string | null;
  budget_owner_id: string | null;
  cost_center_id: string | null;
  department_type: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
  effective_start: Date;
  effective_end: Date | null;
  status: string;
}

const blank = (v?: string | null) => (v && v.trim() ? v.trim() : null);

@Injectable()
export class OrgDepartmentService {
  constructor(private prisma: PrismaService) {}

  private include = {
    company: { select: { id: true, name: true, code: true } },
    division: {
      select: { id: true, name: true, code: true, business_unit: { select: { id: true, name: true, code: true } } },
    },
    parent: { select: { id: true, name: true, code: true } },
    manager: { select: { id: true, first_name: true, last_name: true } },
    budget_owner: { select: { id: true, first_name: true, last_name: true } },
    cost_center: { select: { id: true, name: true, code: true } },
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
    return this.prisma.department.findMany({
      where: {
        company: { organization_id: organizationId },
        ...(companyId ? { company_id: { in: visibleOwnerIds(companies, companyId) } } : {}),
      },
      include: this.include,
      orderBy: [{ code: 'asc' }],
    });
  }

  async costCenters(organizationId: string) {
    await this.assertOrg(organizationId);
    return this.prisma.costCenter.findMany({
      where: { company: { organization_id: organizationId }, status: 'ACTIVE' },
      select: { id: true, name: true, code: true, company_id: true },
      orderBy: { code: 'asc' },
    });
  }

  private async findOwned(organizationId: string, id: string) {
    const dept = await this.prisma.department.findFirst({
      where: { id, company: { organization_id: organizationId } },
    });
    if (!dept) throw new NotFoundException('Department not found');
    return dept;
  }

  private resolve(base: Record<string, any>, dto: Record<string, any>): Resolved {
    const pick = (k: string) => (k in dto && dto[k] !== undefined ? dto[k] : base[k]);
    return {
      name: (pick('name') ?? '').toString().trim(),
      code: (pick('code') ?? '').toString().trim().toUpperCase(),
      description: blank(pick('description')),
      company_id: (pick('company_id') ?? '').toString(),
      division_id: (pick('division_id') ?? '').toString(),
      parent_id: blank(pick('parent_id')),
      manager_id: blank(pick('manager_id')),
      budget_owner_id: blank(pick('budget_owner_id')),
      cost_center_id: blank(pick('cost_center_id')),
      department_type: blank(pick('department_type')),
      contact_email: blank(pick('contact_email')),
      contact_phone: blank(pick('contact_phone')),
      notes: blank(pick('notes')),
      effective_start: new Date(pick('effective_start')),
      effective_end: blank(pick('effective_end')) ? new Date(pick('effective_end')) : null,
      status: pick('status') ?? 'ACTIVE',
    };
  }

  private async validate(organizationId: string, r: Resolved, selfId?: string) {
    if (!r.name) throw new BadRequestException('Department Name is required');
    if (!r.code) throw new BadRequestException('Department Code is required');
    if (isNaN(r.effective_start.getTime())) throw new BadRequestException('Effective Start Date is invalid');
    if (r.effective_end && r.effective_end < r.effective_start) {
      throw new BadRequestException('Effective End Date must not be before the Effective Start Date');
    }

    const companies = await this.companies(organizationId);
    if (!companies.some((c) => c.id === r.company_id)) {
      throw new BadRequestException('Legal Entity does not belong to this organization');
    }

    const clash = await this.prisma.department.findFirst({
      where: { company_id: r.company_id, code: r.code, ...(selfId ? { NOT: { id: selfId } } : {}) },
    });
    if (clash) throw new BadRequestException(`A department with code "${r.code}" already exists in this legal entity`);

    const division = await this.prisma.division.findUnique({ where: { id: r.division_id } });
    if (!division || division.company_id !== r.company_id) {
      throw new BadRequestException('Division is required and must belong to the selected Legal Entity');
    }

    if (r.parent_id) {
      if (r.parent_id === selfId) throw new BadRequestException('A department cannot be its own parent');
      const parent = await this.prisma.department.findUnique({ where: { id: r.parent_id } });
      if (!parent || parent.company_id !== r.company_id) {
        throw new BadRequestException('Parent Department must belong to the same Legal Entity');
      }
      if (parent.division_id !== r.division_id) {
        throw new BadRequestException('Parent Department must belong to the same Division');
      }
      if (selfId) {
        let cur: string | null = parent.parent_id;
        while (cur) {
          if (cur === selfId) throw new BadRequestException('Parent Department would create a circular hierarchy');
          cur = (await this.prisma.department.findUnique({ where: { id: cur }, select: { parent_id: true } }))
            ?.parent_id ?? null;
        }
      }
    }

    for (const [label, id] of [
      ['Head of Department', r.manager_id],
      ['Budget Owner', r.budget_owner_id],
    ] as const) {
      if (!id) continue;
      const emp = await this.prisma.employee.findUnique({ where: { id }, select: { company_id: true } });
      if (!emp || emp.company_id !== r.company_id) {
        throw new BadRequestException(`${label} must be an employee of the selected Legal Entity`);
      }
    }

    if (r.cost_center_id) {
      const cc = await this.prisma.costCenter.findUnique({ where: { id: r.cost_center_id } });
      if (!cc || cc.company_id !== r.company_id) {
        throw new BadRequestException('Cost Center must belong to the selected Legal Entity');
      }
    }

    if (r.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.contact_email)) {
      throw new BadRequestException('Department Email is not a valid email address');
    }
  }

  async create(organizationId: string, dto: OrgCreateDepartmentDto) {
    await this.assertOrg(organizationId);
    const data = this.resolve({}, dto);
    await this.validate(organizationId, data);
    return this.prisma.department.create({ data, include: this.include });
  }

  async update(organizationId: string, id: string, dto: OrgUpdateDepartmentDto) {
    const existing = await this.findOwned(organizationId, id);
    const data = this.resolve(existing, dto);
    await this.validate(organizationId, data, id);

    if (data.company_id !== existing.company_id || data.division_id !== existing.division_id) {
      const child = await this.prisma.department.findFirst({ where: { parent_id: id } });
      if (child) {
        throw new BadRequestException(
          `Sub-department "${child.name}" depends on this department's Legal Entity and Division. Move it first.`,
        );
      }
    }
    return this.prisma.department.update({ where: { id }, data, include: this.include });
  }

  async remove(organizationId: string, id: string) {
    await this.findOwned(organizationId, id);
    const [children, employees, positions] = await Promise.all([
      runUnscoped(() => this.prisma.department.count({ where: { parent_id: id } })),
      runUnscoped(() => this.prisma.employee.count({ where: { department_id: id } })),
      runUnscoped(() => this.prisma.position.count({ where: { department_id: id } })),
    ]);
    if (children || employees || positions) {
      throw new BadRequestException(
        'This department has sub-departments, employees or positions. Set it to Inactive instead of deleting it.',
      );
    }
    await this.prisma.department.delete({ where: { id } });
    return { deleted: true };
  }
}
