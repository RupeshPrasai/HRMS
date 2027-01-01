import { Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { visibleOwnerIds } from '@/common/company-scope';
import { accessOf, changedFieldKeys } from '@/common/employee/self-fields';
import { AccessLevelService } from '@/modules/access-level/access-level.service';
import { requestContext, runUnscoped } from '@/common/request-context';
import { hashPassword } from '@/common/auth/password';
import { ADMIN_ROLE, DEFAULT_ROLES } from '@/common/auth/permissions';
import { randomBytes, randomUUID } from 'crypto';
import { CreateQuickEmployeeDto } from './dto/create-quick-employee.dto';
import { readFile, mkdir, writeFile } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class EmployeeService {
  constructor(private prisma: PrismaService, private levels: AccessLevelService) {}

  async create(createEmployeeDto: CreateEmployeeDto) {
    const company = await this.prisma.company.findUnique({
      where: { id: createEmployeeDto.company_id },
    });
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    // The department must belong to this company or one of its parent companies.
    const department = await this.prisma.department.findUnique({
      where: { id: createEmployeeDto.department_id },
    });
    if (!department) {
      throw new NotFoundException('Department not found');
    }
    const companies = await this.prisma.company.findMany({
      where: { organization_id: company.organization_id },
      select: { id: true, parent_company_id: true },
    });
    if (!visibleOwnerIds(companies, company.id).includes(department.company_id)) {
      throw new BadRequestException('Department is not available to the selected company');
    }

    const employeeId = createEmployeeDto.employee_id?.trim() || (await this.generateEmployeeId());

    try {
      return await this.prisma.employee.create({
        data: { ...this.toData(createEmployeeDto), employee_id: employeeId } as any,
        include: { department: true, company: true },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new ConflictException('An employee with this email or Employee ID already exists');
      }
      throw error;
    }
  }

  /**
   * One-page quick employee. Creates the employee record and, when access is "allow",
   * a login with a generated password (returned once, stored only as a bcrypt hash).
   */
  async quickCreate(dto: CreateQuickEmployeeDto) {
    const company = await this.prisma.company.findUnique({ where: { id: dto.company_id } });
    if (!company) throw new NotFoundException('Company not found');

    const department = await this.prisma.department.findUnique({ where: { id: dto.department_id } });
    if (!department) throw new NotFoundException('Department not found');

    const companies = await this.prisma.company.findMany({
      where: { organization_id: company.organization_id },
      select: { id: true, parent_company_id: true },
    });
    if (!visibleOwnerIds(companies, company.id).includes(department.company_id)) {
      throw new BadRequestException('Department is not available to the selected company');
    }

    if (dto.reports_to_id) {
      const manager = await this.prisma.employee.findUnique({ where: { id: dto.reports_to_id } });
      if (!manager) throw new BadRequestException('Reports To employee not found');
    }

    const email = (dto.work_email || dto.home_email || '').trim().toLowerCase();
    if (!email) throw new BadRequestException('Enter a work email or a home email');
    const loginRequested = dto.access === 'allow';

    const roleName = dto.system_role && DEFAULT_ROLES[dto.system_role] ? dto.system_role : 'Employee';
    if (loginRequested) {
      const actor = requestContext.getStore()?.user;
      const isAdmin = actor?.roles.includes(ADMIN_ROLE);
      if (!isAdmin && !actor?.permissions.includes('USER:CREATE')) {
        throw new ForbiddenException('You do not have permission to create logins');
      }
      if (!isAdmin && roleName === ADMIN_ROLE) {
        throw new ForbiddenException('Only an administrator can create another administrator');
      }
    }

    const [existingEmployee, existingUser] = await Promise.all([
      runUnscoped(() => this.prisma.employee.findUnique({ where: { email } })),
      loginRequested
        ? this.prisma.user.findFirst({ where: { OR: [{ email }, { username: email }] } })
        : Promise.resolve(null),
    ]);
    if (existingEmployee) throw new ConflictException('An employee with this email already exists');
    if (existingUser) throw new ConflictException('A user with this email already exists');

    const password = loginRequested ? randomBytes(9).toString('base64url') : null;
    const employeeCode = dto.employee_id?.trim() || (await this.generateEmployeeId());
    const first_name = dto.first_name.trim();
    const last_name = dto.last_name.trim();

    const extra = Object.entries(dto.extra || {});
    if (extra.length > 60 || extra.some(([, value]) => typeof value !== 'string' || value.length > 500)) {
      throw new BadRequestException('Additional fields must be text of at most 500 characters');
    }

    // Fields without a column go into `details`. The built-in keys below win over `extra`.
    const details = {
      ...Object.fromEntries(extra),
      quick_add: true,
      access: dto.access,
      system_role: dto.system_role || (loginRequested ? 'Employee' : null),
      preferred_name: dto.preferred_name || null,
      marital_status: dto.marital_status || null,
      street2: dto.street2 || null,
      pay_schedule: dto.pay_schedule || null,
      pay_type: dto.pay_type || null,
      pay_rate: dto.pay_rate || null,
      pay_period: dto.pay_period || null,
      work_extension: dto.work_phone_ext || null,
      division_id: dto.division_id || null,
      hire_packet: dto.hire_packet === 'yes',
    };

    const passwordHash = loginRequested ? await hashPassword(password!) : null;

    const employee = await this.prisma.$transaction(async (tx) => {
      const row = await tx.employee.create({
        data: {
          company_id: company.id,
          department_id: department.id,
          employee_id: employeeCode,
          first_name,
          middle_name: dto.middle_name?.trim() || null,
          last_name,
          email,
          personal_email: dto.home_email?.trim().toLowerCase() || null,
          office_email: dto.work_email?.trim().toLowerCase() || null,
          date_of_birth: dto.birth_date ? new Date(dto.birth_date) : null,
          gender: dto.gender || null,
          phone: dto.home_phone || null,
          mobile: dto.mobile_phone || null,
          office_phone: dto.work_phone || null,
          permanent_address: dto.street1 || null,
          permanent_city: dto.city || null,
          permanent_state: dto.province || null,
          permanent_postal: dto.postal_code || null,
          permanent_country: dto.country || null,
          job_title: dto.job_title.trim(),
          employment_type: 'TEMPORARY',
          employment_status: dto.employment_status || 'ACTIVE',
          joined_date: new Date(dto.hire_date),
          reporting_to_id: dto.reports_to_id || null,
          work_location: dto.location || null,
          details: JSON.stringify(details),
        },
        include: { department: true, company: true },
      });
      if (loginRequested) {
        await tx.user.create({
          data: {
            username: email,
            email,
            password_hash: passwordHash!,
            must_change_password: true,
            roles: { connect: { name: roleName } },
            first_name,
            last_name,
            employee_id: row.id,
          },
        });
      }
      return row;
    });

    return {
      employee,
      login_created: loginRequested,
      username: loginRequested ? email : null,
      temporary_password: password,
    };
  }

  /** Next free EMP-0001 style code. */
  async generateEmployeeId(): Promise<string> {
    // Codes are unique across companies, so look at all of them.
    const rows = await runUnscoped(() =>
      this.prisma.employee.findMany({
        where: { employee_id: { startsWith: 'EMP-' } },
        select: { employee_id: true },
      }),
    );
    const max = rows.reduce((m, r) => Math.max(m, Number(r.employee_id.slice(4)) || 0), 0);
    return `EMP-${String(max + 1).padStart(4, '0')}`;
  }

  async addDocument(employeeId: string, documentType: string, file: any) {
    if (!file) throw new BadRequestException('No file uploaded');
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) throw new NotFoundException('Employee not found');

    const extensions: Record<string, string> = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' };
    const ext = extensions[file.mimetype];
    if (!ext) throw new BadRequestException('Only PDF, JPG or PNG files are allowed');

    // Stored outside any publicly served folder; the file name is never taken from the client.
    const relative = join('uploads', 'employee-documents', employee.id, `${randomUUID()}${ext}`);
    await mkdir(join(process.cwd(), 'uploads', 'employee-documents', employee.id), { recursive: true });
    await writeFile(join(process.cwd(), relative), file.buffer);

    const doc = await this.prisma.document.create({
      data: {
        employee_id: employee.id,
        document_type: documentType || 'OTHER',
        title: documentType || file.originalname,
        file_url: relative.replace(/\\/g, '/'),
        file_name: file.originalname,
        file_size: BigInt(file.size),
        mime_type: file.mimetype,
      },
    });
    return { id: doc.id, title: doc.title, file_name: doc.file_name };
  }

  /** The stored file of one of this employee's documents. */
  async documentFile(employeeId: string, documentId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) throw new NotFoundException('Employee not found');
    const doc = await this.prisma.document.findFirst({ where: { id: documentId, employee_id: employee.id } });
    if (!doc) throw new NotFoundException('Document not found');
    const data = await readFile(join(process.cwd(), doc.file_url)).catch(() => null);
    if (!data) throw new NotFoundException('The file is no longer on the server');
    return { data, name: doc.file_name, type: doc.mime_type };
  }

  /** Converts DTO values to what Prisma stores (dates, JSON details). */
  private toData(dto: Partial<CreateEmployeeDto>) {
    const { employee_id, details, date_of_birth, joined_date, ...rest } = dto;
    return {
      ...rest,
      ...(date_of_birth !== undefined ? { date_of_birth: date_of_birth ? new Date(date_of_birth) : null } : {}),
      ...(joined_date ? { joined_date: new Date(joined_date) } : {}),
      ...(details ? { details: JSON.stringify(details) } : {}),
    };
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
        department: { include: { division: true } },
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

    // file_size is a BigInt, which JSON cannot carry.
    return { ...employee, documents: employee.documents.map((d) => ({ ...d, file_size: Number(d.file_size) })) };
  }

  async findByEmail(email: string) {
    return await this.prisma.employee.findUnique({
      where: { email },
      include: {
        department: true,
        company: true,
        reporting_manager: {
          select: { id: true, first_name: true, last_name: true, job_title: true },
        },
      },
    });
  }

  /**
   * A person changing their own record may change only the fields their access level sets to Edit.
   * Returns what to save: `email` is worked out here from the work and home emails, never taken from the request.
   */
  async selfEdit(id: string, input: UpdateEmployeeDto): Promise<UpdateEmployeeDto> {
    const { email: _email, ...dto } = input;
    const current = await this.prisma.employee.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Employee not found');
    const access = await this.levels.fieldAccessFor(id);
    const locked = changedFieldKeys(current as unknown as Record<string, unknown>, dto as unknown as Record<string, unknown>).filter(
      (key) => accessOf(access, key) !== 'edit',
    );
    if (locked.length) throw new ForbiddenException(`You cannot change these fields on your own record: ${locked.join(', ')}`);
    if (dto.office_email === undefined && dto.personal_email === undefined) return dto;
    const office = dto.office_email === undefined ? current.office_email : dto.office_email;
    const personal = dto.personal_email === undefined ? current.personal_email : dto.personal_email;
    return { ...dto, email: office || personal || current.email };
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
      const updated = await this.prisma.employee.update({
        where: { id },
        data: this.toData(updateEmployeeDto) as any,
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

      // An employee who is no longer active cannot log in. Leave or on-leave keeps the login.
      // Only a real change of status touches the login, so saving the form does not
      // undo a login that was deactivated on the Users screen.
      const status = updateEmployeeDto.employment_status;
      if (status) {
        const left = (s: string) => ['INACTIVE', 'RESIGNED', 'TERMINATED'].includes(s);
        if (left(status) !== left(employee.employment_status)) {
          await this.prisma.user.updateMany({
            where: { employee_id: id },
            data: {
              is_active: !left(status),
              deactivated_at: left(status) ? new Date() : null,
              deactivation_reason: left(status) ? `Employee status changed to ${status}` : null,
            },
          });
          // Ends open logins, and keeps old ones from returning if the person comes back.
          await this.prisma.refreshToken.deleteMany({ where: { user: { employee_id: id } } });
        }
      }
      return updated;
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

    // The login is not removed with the employee, so it is switched off in the same step.
    const [, , deleted] = await this.prisma.$transaction([
      this.prisma.refreshToken.deleteMany({ where: { user: { employee_id: id } } }),
      this.prisma.user.updateMany({
        where: { employee_id: id },
        data: { is_active: false, deactivated_at: new Date(), deactivation_reason: 'Employee record deleted' },
      }),
      this.prisma.employee.delete({ where: { id } }),
    ]);
    return deleted;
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
