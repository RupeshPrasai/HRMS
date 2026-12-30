import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CreateEnrollmentDto } from './dto';

@Injectable()
export class AttendanceEnrollmentService {
  constructor(private prisma: PrismaService) {}

  /** Enrollments of one employee, newest first. The employee must be visible to the caller. */
  async findForEmployee(employeeId: string) {
    return this.prisma.attendanceEnrollment.findMany({
      where: { employee_id: employeeId },
      orderBy: { start_date: 'desc' },
    });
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

    const startDate = dto.start_date ? new Date(dto.start_date) : new Date();
    if (Number.isNaN(startDate.getTime())) throw new BadRequestException('Invalid start_date');

    return this.prisma.$transaction(async (tx) => {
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
