import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import type { AuthUser } from '@/common/auth/auth-user';
import { SavePolicyDto } from './dto/policy.dto';
import { DEFAULT_TIMEZONE, utcToLocal } from './local-day';

@Injectable()
export class AttendancePolicyService {
  constructor(private prisma: PrismaService) {}

  /** Every version, newest first. */
  list(companyId: string) {
    if (!companyId) throw new BadRequestException('companyId is required');
    return this.prisma.attendancePolicy.findMany({ where: { company_id: companyId }, orderBy: { effective_from: 'desc' } });
  }

  /** Saving for a date that already has a version replaces it; any other date adds one. */
  async save(dto: SavePolicyDto, user: AuthUser) {
    const effective_from = new Date(dto.effective_from);
    if (Number.isNaN(effective_from.getTime())) throw new BadRequestException('effective_from is not a date');
    if (dto.offline_minutes <= dto.stale_minutes) throw new BadRequestException('A device must count as offline later than it counts as not responding.');
    const { company_id, effective_from: _, ...rules } = dto;
    // A limit left blank must clear the saved one.
    const data = {
      ...rules,
      weekly_after_minutes: dto.weekly_after_minutes ?? null,
      max_shift_minutes: dto.max_shift_minutes ?? null,
      min_rest_minutes: dto.min_rest_minutes ?? null,
      max_week_minutes: dto.max_week_minutes ?? null,
      max_consecutive_days: dto.max_consecutive_days ?? null,
      created_by: user.email,
    };
    const same = await this.prisma.attendancePolicy.findFirst({ where: { company_id, effective_from }, select: { id: true } });
    return same
      ? this.prisma.attendancePolicy.update({ where: { id: same.id }, data })
      : this.prisma.attendancePolicy.create({ data: { ...data, company_id, effective_from } });
  }

  /** Only a version that has not started: removing an older one would change past results. */
  async remove(id: string, companyId: string) {
    const version = await this.prisma.attendancePolicy.findFirst({ where: { id, company_id: companyId } });
    if (!version) throw new NotFoundException('Policy version not found');
    if (version.effective_from.toISOString().slice(0, 10) <= utcToLocal(new Date(), DEFAULT_TIMEZONE).date) {
      throw new BadRequestException('This version has already applied. Save a new one from a later date instead.');
    }
    await this.prisma.attendancePolicy.delete({ where: { id } });
    return { id };
  }
}
