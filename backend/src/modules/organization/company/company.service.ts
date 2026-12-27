import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Injectable()
export class CompanyService {
  constructor(private prisma: PrismaService) {}

  private withParsedDates<T extends { established_on?: string }>(dto: T) {
    const { established_on, ...rest } = dto;
    return established_on ? { ...rest, established_on: new Date(established_on) } : rest;
  }

  async create(organizationId: string, createCompanyDto: CreateCompanyDto) {
    // Verify organization exists
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    // If parent_company_id is provided, verify it exists and belongs to same organization
    if (createCompanyDto.parent_company_id) {
      const parentCompany = await this.prisma.company.findUnique({
        where: { id: createCompanyDto.parent_company_id },
      });

      if (!parentCompany) {
        throw new NotFoundException('Parent company not found');
      }

      if (parentCompany.organization_id !== organizationId) {
        throw new BadRequestException('Parent company must belong to the same organization');
      }
    }

    try {
      return await this.prisma.company.create({
        data: {
          ...this.withParsedDates(createCompanyDto),
          organization_id: organizationId,
        },
        include: {
          parent_company: true,
          child_companies: true,
          branches: true,
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Company code already exists');
      }
      throw error;
    }
  }

  async findAll(organizationId: string) {
    // Verify organization exists
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return await this.prisma.company.findMany({
      where: { organization_id: organizationId },
      include: {
        parent_company: true,
        child_companies: true,
        branches: true,
        departments: true,
      },
    });
  }

  async findOne(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id },
      include: {
        organization: true,
        parent_company: true,
        child_companies: true,
        branches: true,
        departments: true,
      },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    return company;
  }

  // Get company hierarchy tree with all descendants
  async getHierarchy(companyId: string) {
    const company = await this.findOne(companyId);

    return {
      ...company,
      children: await this.getChildrenRecursive(companyId),
    };
  }

  private async getChildrenRecursive(companyId: string) {
    const childCompanies = await this.prisma.company.findMany({
      where: { parent_company_id: companyId },
      include: {
        branches: true,
        departments: true,
      },
    });

    return Promise.all(
      childCompanies.map(async (child) => ({
        ...child,
        children: await this.getChildrenRecursive(child.id),
      }))
    );
  }

  // Get all parent companies (root level)
  async getParentCompanies(organizationId: string) {
    return await this.prisma.company.findMany({
      where: {
        organization_id: organizationId,
        parent_company_id: null,
      },
      include: {
        child_companies: {
          include: {
            child_companies: true,
          },
        },
      },
    });
  }

  // Get all child companies of a parent
  async getChildCompanies(parentCompanyId: string) {
    const parentCompany = await this.prisma.company.findUnique({
      where: { id: parentCompanyId },
    });

    if (!parentCompany) {
      throw new NotFoundException('Parent company not found');
    }

    return await this.prisma.company.findMany({
      where: { parent_company_id: parentCompanyId },
      include: {
        child_companies: true,
        branches: true,
        departments: true,
      },
    });
  }

  async update(id: string, updateCompanyDto: UpdateCompanyDto) {
    const company = await this.prisma.company.findUnique({
      where: { id },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    // If updating parent_company_id, validate it
    if (updateCompanyDto.parent_company_id !== undefined && updateCompanyDto.parent_company_id !== company.parent_company_id) {
      if (updateCompanyDto.parent_company_id) {
        const parentCompany = await this.prisma.company.findUnique({
          where: { id: updateCompanyDto.parent_company_id },
        });

        if (!parentCompany) {
          throw new NotFoundException('Parent company not found');
        }

        if (parentCompany.organization_id !== company.organization_id) {
          throw new BadRequestException('Parent company must belong to the same organization');
        }

        // Prevent circular hierarchy (a company cannot be its own ancestor)
        const isDescendant = await this.isDescendantOf(updateCompanyDto.parent_company_id, id);
        if (isDescendant) {
          throw new BadRequestException('Cannot set a descendant company as parent (circular hierarchy)');
        }
      }
    }

    try {
      return await this.prisma.company.update({
        where: { id },
        data: this.withParsedDates(updateCompanyDto),
        include: {
          parent_company: true,
          child_companies: true,
          branches: true,
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Company code already exists');
      }
      throw error;
    }
  }

  private async isDescendantOf(ancestorId: string, companyId: string): Promise<boolean> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company || !company.parent_company_id) {
      return false;
    }

    if (company.parent_company_id === ancestorId) {
      return true;
    }

    return this.isDescendantOf(ancestorId, company.parent_company_id);
  }

  async remove(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const children = await this.prisma.company.findMany({
      where: { parent_company_id: id },
      select: { name: true },
    });

    if (children.length > 0) {
      const names = children.map((c) => c.name).join(', ');
      throw new ConflictException(
        `Cannot delete "${company.name}" because it has ${children.length} child ${children.length === 1 ? 'company' : 'companies'} (${names}). Delete or move the child companies first.`,
      );
    }

    try {
      return await this.prisma.company.delete({
        where: { id },
      });
    } catch (err: any) {
      if (err?.code === 'P2003' || err?.code === 'P2014') {
        throw new ConflictException(
          `Cannot delete "${company.name}" because it still has linked records (departments, divisions, locations or employees). Remove them first.`,
        );
      }
      throw err;
    }
  }
}
