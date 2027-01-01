import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/auth-user';
import { PrismaService } from '@/common/database/prisma.service';
import { localToUtc } from './connector/local-time';
import { AddPunchDto, ChangePunchDto } from './dto/punch-correction.dto';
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
        role: dto.role ?? null,
        // A punch added on a shift's row stays with that shift.
        for_date: dto.for_date ?? null,
        for_slot: dto.for_slot ?? null,
        changes: { create: { company_id, action: 'ADDED', detail: dto.role ?? null, reason: dto.reason.trim(), changed_by: nameOf(user) } },
      },
    });
  }

  /** Leaves a punch out, puts it back, or says what it was. Its time is never changed. */
  async change(id: string, dto: ChangePunchDto, user: AuthUser) {
    const { company_id, action } = dto;
    const punch = await this.prisma.attendancePunch.findFirst({ where: { id, company_id } });
    if (!punch) throw new NotFoundException('Punch not found');
    const by = nameOf(user);
    const reason = dto.reason?.trim() || null;
    if (action !== 'RESTORE' && !reason) throw new BadRequestException('Give a reason.');
    const data = {
      IGNORE: { ignored_at: new Date(), ignored_by: by, ignored_reason: reason },
      RESTORE: { ignored_at: null, ignored_by: null, ignored_reason: null },
      // Naming the type also ties it to the shift it was named on.
      SET_TYPE: { role: dto.role ?? null, for_date: dto.role ? (dto.for_date ?? null) : null, for_slot: dto.role ? (dto.for_slot ?? null) : null },
    }[action];
    const done = { IGNORE: 'IGNORED', RESTORE: 'RESTORED', SET_TYPE: 'TYPE_CHANGED' }[action];
    const [row] = await this.prisma.$transaction([
      this.prisma.attendancePunch.update({ where: { id }, data }),
      this.prisma.attendancePunchChange.create({
        data: { company_id, punch_id: id, action: done, detail: action === 'SET_TYPE' ? (dto.role ?? null) : null, reason, changed_by: by },
      }),
    ]);
    return row;
  }
}
