import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/auth-user';
import { PrismaService } from '@/common/database/prisma.service';
import { MarkLeaveDto } from './dto/leave.dto';

const MAX_DAYS = 62;
const DAY_MS = 86_400_000;
const nameOf = (user: AuthUser) => `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username;

@Injectable()
export class LeaveService {
  constructor(private prisma: PrismaService) {}

  /** One row per date. Marking a date again replaces what was there, which is kept as removed. */
  async mark(dto: MarkLeaveDto, user: AuthUser) {
    const { company_id, employee_id, portion } = dto;
    const from = Date.parse(`${dto.from}T00:00:00Z`);
    const to = Date.parse(`${dto.to}T00:00:00Z`);
    if (Number.isNaN(from) || Number.isNaN(to) || to < from) throw new BadRequestException('Enter a valid date range.');
    const days = (to - from) / DAY_MS + 1;
    if (days > MAX_DAYS) throw new BadRequestException(`Mark at most ${MAX_DAYS} days at a time.`);
    if (portion !== 'FULL' && days > 1) throw new BadRequestException('Half day leave is for a single date.');
    if (!dto.reason.trim()) throw new BadRequestException('Give a reason.');
    const employee = await this.prisma.employee.findFirst({ where: { id: employee_id, company_id }, select: { id: true } });
    if (!employee) throw new BadRequestException('Employee not found in this company.');

    const dates = Array.from({ length: days }, (_, i) => new Date(from + i * DAY_MS));
    const by = nameOf(user);
    await this.prisma.$transaction([
      this.prisma.attendanceLeave.updateMany({
        where: { company_id, employee_id, date: { in: dates }, removed_at: null },
        data: { removed_at: new Date(), removed_by: by },
      }),
      this.prisma.attendanceLeave.createMany({
        data: dates.map((date) => ({ company_id, employee_id, date, portion, leave_type: dto.leave_type || null, reason: dto.reason.trim(), created_by: by })),
      }),
    ]);
    return { marked: days };
  }

  async remove(id: string, companyId: string, user: AuthUser) {
    const { count } = await this.prisma.attendanceLeave.updateMany({
      where: { id, company_id: companyId, removed_at: null },
      data: { removed_at: new Date(), removed_by: nameOf(user) },
    });
    if (!count) throw new NotFoundException('Leave not found');
    return { removed: true };
  }
}
