import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@Injectable()
export class DepartmentService {
  constructor(private prisma: PrismaService) {}

  async create(createDepartmentDto: CreateDepartmentDto) {
    // Verify company exists
    const company = await this.prisma.company.findUnique({
      where: { id: createDepartmentDto.company_id },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    // If branch_id is provided, verify it exists
    if (createDepartmentDto.branch_id) {
      const branch = await this.prisma.branch.findUnique({
        where: { id: createDepartmentDto.branch_id },
      });

      if (!branch) {
        throw new NotFoundException('Branch not found');
      }
    }

    // If parent_id is provided, verify it exists
    if (createDepartmentDto.parent_id) {
      const parentDept = await this.prisma.department.findUnique({
        where: { id: createDepartmentDto.parent_id },
      });

      if (!parentDept) {
        throw new NotFoundException('Parent department not found');
      }
    }

    // If manager_id is provided, verify it exists
    if (createDepartmentDto.manager_id) {
      const manager = await this.prisma.employee.findUnique({
        where: { id: createDepartmentDto.manager_id },
      });

      if (!manager) {
        throw new NotFoundException('Manager not found');
      }
    }

    try {
      return await this.prisma.department.create({
        data: createDepartmentDto,
        include: {
          company: true,
          branch: true,
          parent: true,
          sub_departments: true,
          manager: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              job_title: true,
            },
          },
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Department code already exists in this company');
      }
      throw error;
    }
  }

  async findAll(companyId?: string, branchId?: string) {
    const where: any = {};

    if (companyId) {
      where.company_id = companyId;
    }

    if (branchId) {
      where.branch_id = branchId;
    }

    return await this.prisma.department.findMany({
      where,
      include: {
        company: true,
        branch: true,
        parent: true,
        sub_departments: true,
        manager: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            job_title: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async findOne(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
      include: {
        company: true,
        branch: true,
        parent: true,
        sub_departments: {
          include: {
            employees: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
                job_title: true,
                employment_status: true,
              },
            },
          },
        },
        employees: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            job_title: true,
            employment_status: true,
          },
        },
        manager: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            job_title: true,
          },
        },
      },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    return department;
  }

  async update(id: string, updateDepartmentDto: UpdateDepartmentDto) {
    const department = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    // If parent_id is being updated, verify it exists and check for circular reference
    if (updateDepartmentDto.parent_id) {
      const parentDept = await this.prisma.department.findUnique({
        where: { id: updateDepartmentDto.parent_id },
      });

      if (!parentDept) {
        throw new NotFoundException('Parent department not found');
      }

      // Check for circular reference
      if (updateDepartmentDto.parent_id === id) {
        throw new BadRequestException(
          'A department cannot be its own parent',
        );
      }
    }

    // If manager_id is being updated, verify it exists
    if (updateDepartmentDto.manager_id) {
      const manager = await this.prisma.employee.findUnique({
        where: { id: updateDepartmentDto.manager_id },
      });

      if (!manager) {
        throw new NotFoundException('Manager not found');
      }
    }

    try {
      return await this.prisma.department.update({
        where: { id },
        data: updateDepartmentDto,
        include: {
          company: true,
          branch: true,
          parent: true,
          sub_departments: true,
          manager: {
            select: {
              id: true,
              first_name: true,
              last_name: true,
              job_title: true,
            },
          },
        },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('Department code already exists in this company');
      }
      throw error;
    }
  }

  async remove(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    // Check if department has employees
    const employees = await this.prisma.employee.findMany({
      where: { department_id: id },
    });

    if (employees.length > 0) {
      throw new BadRequestException(
        'Cannot delete department with active employees. Please reassign or deactivate employees first.',
      );
    }

    // Check if department has sub-departments
    const subDepts = await this.prisma.department.findMany({
      where: { parent_id: id },
    });

    if (subDepts.length > 0) {
      throw new BadRequestException(
        'Cannot delete department with sub-departments. Please delete or reassign sub-departments first.',
      );
    }

    return await this.prisma.department.delete({
      where: { id },
    });
  }

  async getDepartmentHierarchy(companyId: string) {
    const departments = await this.prisma.department.findMany({
      where: {
        company_id: companyId,
        parent_id: null, // Only root departments
      },
      include: {
        sub_departments: {
          include: {
            sub_departments: {
              include: {
                employees: {
                  select: {
                    id: true,
                    first_name: true,
                    last_name: true,
                  },
                },
              },
            },
            employees: {
              select: {
                id: true,
                first_name: true,
                last_name: true,
              },
            },
          },
        },
        employees: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
          },
        },
      },
    });

    return departments;
  }

  async getDepartmentStats(departmentId: string) {
    const department = await this.prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    const employees = await this.prisma.employee.findMany({
      where: { department_id: departmentId },
    });

    const activeEmployees = employees.filter(e => e.employment_status === 'ACTIVE');

    return {
      departmentId,
      name: department.name,
      total_employees: employees.length,
      active_employees: activeEmployees.length,
      by_employment_type: {
        FULL_TIME: employees.filter(e => e.employment_type === 'FULL_TIME').length,
        PART_TIME: employees.filter(e => e.employment_type === 'PART_TIME').length,
        CONTRACT: employees.filter(e => e.employment_type === 'CONTRACT').length,
        TEMPORARY: employees.filter(e => e.employment_type === 'TEMPORARY').length,
      },
      by_status: {
        ACTIVE: activeEmployees.length,
        INACTIVE: employees.filter(e => e.employment_status === 'INACTIVE').length,
        ON_LEAVE: employees.filter(e => e.employment_status === 'ON_LEAVE').length,
        RESIGNED: employees.filter(e => e.employment_status === 'RESIGNED').length,
        TERMINATED: employees.filter(e => e.employment_status === 'TERMINATED').length,
      },
    };
  }
}
