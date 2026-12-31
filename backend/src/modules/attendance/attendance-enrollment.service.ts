import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { cached } from '@/common/cache/cache';
import { CreateEnrollmentDto } from './dto';
import { DEFAULT_TIMEZONE, utcToLocal } from './local-day';

@Injectable()
export class AttendanceEnrollmentService {
  constructor(private prisma: PrismaService) {}

  /** Every current employee of a company with their PIN, and PINs seen on devices that nobody has. */
  async overview(companyId: string) {
    if (!companyId) throw new BadRequestException('companyId is required');
    return cached('enrolment-overview', { companyId }, ['punches', 'enrollments', 'people'], () => this.loadOverview(companyId));
  }

  private async loadOverview(companyId: string) {
    const [employees, enrollments, unmatched] = await Promise.all([
      this.prisma.employee.findMany({
        where: { company_id: companyId, employment_status: { in: ['ACTIVE', 'ON_LEAVE'] } },
        select: { id: true, employee_id: true, first_name: true, last_name: true, department: { select: { name: true } } },
        orderBy: [{ first_name: 'asc' }, { last_name: 'asc' }],
      }),
      this.prisma.attendanceEnrollment.findMany({ where: { company_id: companyId, end_date: null } }),
      this.prisma.attendancePunch.findMany({
        where: { company_id: companyId, employee_id: null },
        select: { device_pin: true, punched_at: true },
      }),
    ]);

    const pins = new Map<string, { device_pin: string; count: number; last_at: Date }>();
    for (const punch of unmatched) {
      const row = pins.get(punch.device_pin) ?? { device_pin: punch.device_pin, count: 0, last_at: punch.punched_at };
      row.count++;
      if (punch.punched_at > row.last_at) row.last_at = punch.punched_at;
      pins.set(punch.device_pin, row);
    }

    return {
      employees: employees.map((e) => {
        const current = enrollments.find((x) => x.employee_id === e.id);
        return {
          id: e.id,
          code: e.employee_id,
          name: `${e.first_name} ${e.last_name}`,
          department: e.department?.name ?? null,
          enrollment: current
            ? { id: current.id, device_pin: current.device_pin, start_date: current.start_date.toISOString().slice(0, 10) }
            : null,
        };
      }),
      unmatched: [...pins.values()].sort((a, b) => a.device_pin.localeCompare(b.device_pin, undefined, { numeric: true })),
    };
  }

  /** Links punches already received under this PIN, from the start date on (device local day). */
  private async linkPunches(companyId: string, employeeId: string, pin: string, startDate: Date) {
    const waiting = await this.prisma.attendancePunch.findMany({
      where: { company_id: companyId, device_pin: pin, employee_id: null },
      select: { id: true, punched_at: true, device: { select: { timezone: true } } },
    });
    const from = startDate.toISOString().slice(0, 10);
    const ids = waiting.filter((p) => utcToLocal(p.punched_at, p.device?.timezone ?? DEFAULT_TIMEZONE).date >= from).map((p) => p.id);
    if (ids.length) {
      await this.prisma.attendancePunch.updateMany({ where: { company_id: companyId, id: { in: ids } }, data: { employee_id: employeeId } });
    }
    return ids.length;
  }

  /** Undoes a PIN given by mistake: its punches go back to unmatched. */
  async remove(id: string) {
    const row = await this.prisma.attendanceEnrollment.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Enrollment not found');
    await this.prisma.attendancePunch.updateMany({
      where: { company_id: row.company_id, device_pin: row.device_pin, employee_id: row.employee_id },
      data: { employee_id: null },
    });
    await this.prisma.attendanceEnrollment.delete({ where: { id } });
    return { id };
  }

  /** Enrollments of one employee, newest first. The employee must be visible to the caller. */
  async findForEmployee(employeeId: string) {
    return cached('enrolments', { employeeId }, ['enrollments', 'people'], () =>
      this.prisma.attendanceEnrollment.findMany({ where: { employee_id: employeeId }, orderBy: { start_date: 'desc' } }),
    );
  }

  /**
   * Gives an employee a device PIN from start_date. Any open enrollment of the same employee
   * is ended the day before, so an employee has one open PIN at a time.
   */
  async create(dto: CreateEnrollmentDto) {
    // Reading the employee applies the caller's scope: an employee outside it is "not found".
    const employee = await this.prisma.employee.findUnique({
      where: { id: dto.employee_id },
      select: { id: true, company_id: true },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    const taken = await this.prisma.attendanceEnrollment.findFirst({
      where: { company_id: employee.company_id, device_pin: dto.device_pin, end_date: null },
      select: { employee_id: true },
    });
    if (taken && taken.employee_id !== employee.id) {
      throw new ConflictException(`Device PIN ${dto.device_pin} is already used by another employee in this company`);
    }

    // A date without a time, so it compares cleanly with punch days.
    const startDate = new Date(dto.start_date?.slice(0, 10) ?? utcToLocal(new Date(), DEFAULT_TIMEZONE).date);
    if (Number.isNaN(startDate.getTime())) throw new BadRequestException('Invalid start_date');

    // The same PIN again, or one starting on or after the new date, is replaced outright, not ended.
    const replaced = await this.prisma.attendanceEnrollment.findMany({
      where: { employee_id: employee.id, end_date: null, OR: [{ start_date: { gte: startDate } }, { device_pin: dto.device_pin }] },
      select: { id: true },
    });
    for (const row of replaced) await this.remove(row.id);

    const enrollment = await this.prisma.$transaction(async (tx) => {
      const open = await tx.attendanceEnrollment.findMany({
        where: { employee_id: employee.id, end_date: null },
      });
      const dayBefore = new Date(startDate.getTime() - 24 * 60 * 60 * 1000);
      for (const row of open) {
        await tx.attendanceEnrollment.update({ where: { id: row.id }, data: { end_date: dayBefore } });
      }
      return tx.attendanceEnrollment.create({
        data: {
          company_id: employee.company_id,
          employee_id: employee.id,
          device_pin: dto.device_pin,
          start_date: startDate,
        },
      });
    });
    const linked = await this.linkPunches(employee.company_id, employee.id, dto.device_pin, startDate);
    return { ...enrollment, linked_punches: linked };
  }

  /** Ends an enrollment. Its punches stay linked to the employee they matched when they were stored. */
  async end(id: string, endDate: string) {
    const row = await this.prisma.attendanceEnrollment.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Enrollment not found');
    const end = new Date(endDate);
    if (Number.isNaN(end.getTime()) || end < row.start_date) {
      throw new BadRequestException('end_date must be on or after the start date');
    }
    return this.prisma.attendanceEnrollment.update({ where: { id }, data: { end_date: end } });
  }
}
