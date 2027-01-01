import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CopyHolidaysDto, CreateHolidayDto } from './dto/holiday.dto';

/** Holiday dates are calendar days, stored at midnight UTC so no time zone can shift them. */
const dayOf = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00.000Z`);

@Injectable()
export class HolidayService {
  constructor(private prisma: PrismaService) {}

  private async assertOrg(organizationId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new NotFoundException('Organization not found');
  }

  private yearRange(year: number) {
    return { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) };
  }

  private data(dto: CreateHolidayDto) {
    const date = dayOf(dto.date);
    const end = dto.end_date ? dayOf(dto.end_date) : null;
    if (end && end < date) {
      throw new BadRequestException('"To" date must not be before "From" date');
    }
    if (dto.pay?.mode === 'HOURS' && !dto.pay.rows?.length) {
      throw new BadRequestException('Enter the holiday hours');
    }
    if (dto.pay?.mode === 'RATE' && !dto.pay.rate) {
      throw new BadRequestException('Enter the pay rate multiplier');
    }
    return {
      end_date: end && end > date ? end : null,
      hidden: dto.hidden ?? false,
      audience: dto.audience ? JSON.stringify(dto.audience) : null,
      pay: dto.pay ? JSON.stringify(dto.pay) : null,
      name: dto.name.trim(),
      date,
      type: dto.type || 'PUBLIC',
      country: dto.country?.trim() || null,
      description: dto.description?.trim() || null,
    };
  }

  private present<T extends { audience: string | null; pay: string | null }>(holiday: T) {
    return {
      ...holiday,
      audience: holiday.audience ? JSON.parse(holiday.audience) : null,
      pay: holiday.pay ? JSON.parse(holiday.pay) : null,
    };
  }

  async findAll(organizationId: string, year: number) {
    await this.assertOrg(organizationId);
    const rows = await this.prisma.holiday.findMany({
      where: { organization_id: organizationId, date: this.yearRange(year) },
      orderBy: { date: 'asc' },
    });
    return rows.map((h) => this.present(h));
  }

  async create(organizationId: string, dto: CreateHolidayDto) {
    await this.assertOrg(organizationId);
    const created = await this.prisma.holiday.create({
      data: { organization_id: organizationId, ...this.data(dto) },
    });
    return this.present(created);
  }

  async update(organizationId: string, id: string, dto: CreateHolidayDto) {
    const existing = await this.prisma.holiday.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Holiday not found');
    // The form does not send a type, so an edit keeps the type the holiday already has.
    const updated = await this.prisma.holiday.update({
      where: { id },
      data: { ...this.data(dto), type: dto.type || existing.type },
    });
    return this.present(updated);
  }

  async remove(organizationId: string, id: string) {
    const existing = await this.prisma.holiday.findFirst({ where: { id, organization_id: organizationId } });
    if (!existing) throw new NotFoundException('Holiday not found');
    await this.prisma.holiday.delete({ where: { id } });
    return { success: true };
  }

  /**
   * Copies last year's holidays into another year. Each date keeps its month and day,
   * so "New Year's Day" lands on January 1 of the new year. Holidays already present
   * in the target year (same name and date) are skipped.
   */
  async copyYear(organizationId: string, dto: CopyHolidaysDto) {
    await this.assertOrg(organizationId);
    if (dto.from_year === dto.to_year) {
      throw new BadRequestException('Choose a different year to copy into');
    }

    const source = await this.prisma.holiday.findMany({
      where: { organization_id: organizationId, date: this.yearRange(dto.from_year) },
      orderBy: { date: 'asc' },
    });
    if (source.length === 0) {
      throw new BadRequestException(`No holidays found for ${dto.from_year}`);
    }

    const target = await this.prisma.holiday.findMany({
      where: { organization_id: organizationId, date: this.yearRange(dto.to_year) },
    });
    const taken = new Set(target.map((h) => `${h.name}|${h.date.toISOString()}`));

    const rows = source.flatMap((h) => {
      const month = h.date.getUTCMonth();
      // Clamp 29 February (or any day missing in the target month) to the month's last day.
      const lastDay = new Date(Date.UTC(dto.to_year, month + 1, 0)).getUTCDate();
      const day = Math.min(h.date.getUTCDate(), lastDay);
      const date = new Date(Date.UTC(dto.to_year, month, day));
      if (taken.has(`${h.name}|${date.toISOString()}`)) return [];
      return [{
        organization_id: organizationId,
        name: h.name,
        date,
        type: h.type,
        country: h.country,
        description: h.description,
        end_date: h.end_date ? new Date(date.getTime() + (h.end_date.getTime() - h.date.getTime())) : null,
        hidden: h.hidden,
        audience: h.audience,
        pay: h.pay,
      }];
    });

    if (rows.length) {
      await this.prisma.holiday.createMany({ data: rows });
    }
    return { created: rows.length, skipped: source.length - rows.length };
  }
}
