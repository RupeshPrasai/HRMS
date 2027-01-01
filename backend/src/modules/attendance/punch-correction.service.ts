import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/auth-user';
import { PrismaService } from '@/common/database/prisma.service';
import { localToUtc } from './connector/local-time';
import { AddPunchDto, IgnorePunchDto } from './dto/punch-correction.dto';
import { DEFAULT_TIMEZONE } from './local-day';

const nameOf = (user: AuthUser) => `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username;

/** Punches put right by hand. What a device sent is never changed or deleted. */
@Injectable()
export class PunchCorrectionService {
  constructor(private prisma: PrismaService) {}

  async add(dto: AddPunchDto, user: AuthUser) {
    const { company_id, employee_id, date, time } = dto;
    const at = localToUtc(`${date}T${time}:00`, DEFAULT_TIMEZONE);
    if (!at) throw new BadRequestException('Enter a valid date and time.');
    if (at.getTime() > Date.now()) throw new BadRequestException('A punch cannot be added for a time that has not come yet.');
    if (!dto.reason.trim()) throw new BadRequestException('Give a reason.');
    const employee = await this.prisma.employee.findFirst({ where: { id: employee_id, company_id }, select: { id: true } });
    if (!employee) throw new BadRequestException('Employee not found in this company.');

    const dedupe_key = [company_id, 'manual', employee_id, at.toISOString()].join('|');
    const same = await this.prisma.attendancePunch.findFirst({ where: { company_id, dedupe_key } });
    if (same) {
      throw new BadRequestException(same.ignored_at ? 'A punch was added at this time and then ignored. Restore it instead.' : 'A punch was already added at this time.');
    }
    const enrollment = await this.prisma.attendanceEnrollment.findFirst({ where: { company_id, employee_id }, orderBy: { start_date: 'desc' } });
    return this.prisma.attendancePunch.create({
      data: {
        company_id,
        employee_id,
        device_pin: enrollment?.device_pin ?? '',
        punched_at: at,
        source: 'MANUAL',
        reason: dto.reason.trim(),
        added_by: nameOf(user),
        dedupe_key,
      },
    });
  }

  /** Leaves a punch out of attendance, or puts it back. */
  async setIgnored(id: string, dto: IgnorePunchDto, user: AuthUser) {
    const punch = await this.prisma.attendancePunch.findFirst({ where: { id, company_id: dto.company_id } });
    if (!punch) throw new NotFoundException('Punch not found');
    return this.prisma.attendancePunch.update({
      where: { id },
      data: dto.ignored
        ? { ignored_at: new Date(), ignored_by: nameOf(user), ignored_reason: dto.reason!.trim() }
        : { ignored_at: null, ignored_by: null, ignored_reason: null },
    });
  }
}
