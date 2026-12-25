import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeeService {
  constructor(private prisma: PrismaService) {}

  async create(createEmployeeDto: CreateEmployeeDto) {
    // Verify company exists
    const company = await this.prisma.company.findUnique({
      where: { id: createEmployeeDto.company_id },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    // Verify department exists
    const department = await this.prisma.department.findUnique({
      where: { id: createEmployeeDto.department_id },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    // Generate employee ID if not provided
    const employeeId = await this.generateEmployeeId(company.id);

    try {
      return await this.prisma.employee.create({
        data: {
          ...createEmployeeDto,
          employee_id: employeeId,
        },
        include: {
          department: true,
          company: true,
          reporting_manager: {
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
        throw new ConflictException('Employee with this email already exists');
      }
      throw error;
    }
  }

  async findAll(companyId?: string, departmentId?: string) {
    const where: any = {};

    if (companyId) {
      where.company_id = companyId;
    }

    if (departmentId) {
      where.department_id = departmentId;
    }

    return await this.prisma.employee.findMany({
      where,
      include: {
        department: true,
        company: true,
        reporting_manager: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            job_title: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        company: true,
        branch: true,
        reporting_manager: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            job_title: true,
          },
        },
        direct_reports: {
          select: {
            id: true,
            first_name: true,
            last_name: true,
            job_title: true,
          },
        },
        employment_history: {
          orderBy: {
            start_date: 'desc',
          },
        },
        documents: true,
        emergency_contacts: true,
        family_members: true,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return employee;
  }

  async findByEmail(email: string) {
    return await this.prisma.employee.findUnique({
      where: { email },
      include: {
        department: true,
        company: true,
        reporting_manager: true,
      },
    });
  }

  async update(id: string, updateEmployeeDto: UpdateEmployeeDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // If department is being updated, verify it exists
    if (updateEmployeeDto.department_id) {
      const department = await this.prisma.department.findUnique({
        where: { id: updateEmployeeDto.department_id },
      });

      if (!department) {
        throw new NotFoundException('Department not found');
      }
    }

    // If reporting manager is being updated, verify it exists
    if (updateEmployeeDto.reporting_to_id) {
      const manager = await this.prisma.employee.findUnique({
        where: { id: updateEmployeeDto.reporting_to_id },
      });

      if (!manager) {
        throw new NotFoundException('Manager not found');
      }
    }

    try {
      return await this.prisma.employee.update({
        where: { id },
        data: updateEmployeeDto,
        include: {
          department: true,
          company: true,
          reporting_manager: {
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
        throw new ConflictException('Employee with this email already exists');
      }
      throw error;
    }
  }

  async remove(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    // Check if employee is a manager
    const directReports = await this.prisma.employee.findMany({
      where: { reporting_to_id: id },
    });

    if (directReports.length > 0) {
      throw new BadRequestException(
        'Cannot delete employee who is managing others. Reassign reports first.',
      );
    }

    return await this.prisma.employee.delete({
      where: { id },
    });
  }

  private async generateEmployeeId(companyId: string): Promise<string> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    const count = await this.prisma.employee.count({
      where: { company_id: companyId },
    });

    const companyCode = company?.code || 'EMP';
    const year = new Date().getFullYear();
    const sequence = String(count + 1).padStart(5, '0');

    return `${companyCode}${year}${sequence}`;
  }

  async getEmployeesByManager(managerId: string) {
    return await this.prisma.employee.findMany({
      where: { reporting_to_id: managerId },
      include: {
        department: true,
      },
    });
  }

  async getDepartmentHeadcount(departmentId: string) {
    const employees = await this.prisma.employee.findMany({
      where: {
        department_id: departmentId,
        employment_status: 'ACTIVE',
      },
    });

    return {
      departmentId,
      total_headcount: employees.length,
      by_employment_type: {
        FULL_TIME: employees.filter(e => e.employment_type === 'FULL_TIME').length,
        PART_TIME: employees.filter(e => e.employment_type === 'PART_TIME').length,
        CONTRACT: employees.filter(e => e.employment_type === 'CONTRACT').length,
        TEMPORARY: employees.filter(e => e.employment_type === 'TEMPORARY').length,
      },
    };
  }
}
