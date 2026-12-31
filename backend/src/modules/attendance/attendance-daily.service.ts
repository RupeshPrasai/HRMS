import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { cached } from '@/common/cache/cache';
import { HolidayService } from '../holiday/holiday.service';
import { DEFAULT_TIMEZONE, utcToLocal } from './local-day';

export interface DayPunch {
  id: string;
  time: string;
  direction: string;
  device: string | null;
  source: string;
}

/**
 * The day's first arrival and last departure. A key press is trusted when there is one:
 * a punch marked OUT is never the arrival, and one marked IN is never the departure.
 */
export function summarise(punches: DayPunch[]) {
  const first = punches.find((p) => p.direction !== 'OUT') ?? null;
  const last = [...punches].reverse().find((p) => p !== first && p.direction !== 'IN' && (!first || p.time > first.time)) ?? null;
  const seconds = (t: string) => t.split(':').reduce((total, part) => total * 60 + Number(part), 0);
  return {
    first_in: first?.time ?? null,
    last_out: last?.time ?? null,
    minutes: first && last ? Math.floor((seconds(last.time) - seconds(first.time)) / 60) : null,
  };
}

@Injectable()
export class AttendanceDailyService {
  constructor(
    private prisma: PrismaService,
    private holidays: HolidayService,
  ) {}

  /** One row per person who punched on the date, as their device's clock shows it. */
  async day(companyId: string, date: string) {
    const middle = Date.parse(`${date}T12:00:00Z`);
    if (!companyId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(middle)) {
      throw new BadRequestException('companyId and date (YYYY-MM-DD) are required');
    }
    return cached('daily', { companyId, date }, ['punches', 'devices', 'enrollments', 'people', 'holidays', 'org'], () => this.load(companyId, date, middle));
  }

  private async load(companyId: string, date: string, middle: number) {
    // A wide window covers every timezone; the exact day is decided per device below.
    const punches = await this.prisma.attendancePunch.findMany({
      where: { company_id: companyId, punched_at: { gte: new Date(middle - 36 * 3600_000), lte: new Date(middle + 36 * 3600_000) } },
      orderBy: { punched_at: 'asc' },
      include: {
        device: { select: { name: true, timezone: true } },
        employee: {
          select: {
            id: true,
            employee_id: true,
            first_name: true,
            last_name: true,
            department_id: true,
            work_location: true,
            department: { select: { name: true } },
          },
        },
      },
    });

    const people = new Map<string, { employee: (typeof punches)[number]['employee']; pin: string; punches: DayPunch[] }>();
    for (const punch of punches) {
      const local = utcToLocal(punch.punched_at, punch.device?.timezone ?? DEFAULT_TIMEZONE);
      if (local.date !== date) continue;
      const key = punch.employee_id ?? `pin:${punch.device_pin}`;
      const person = people.get(key) ?? { employee: punch.employee, pin: punch.device_pin, punches: [] };
      person.punches.push({
        id: punch.id,
        time: local.time,
        direction: punch.direction,
        device: punch.device?.name ?? null,
        source: punch.source,
      });
      people.set(key, person);
    }

    const holidayFor = await this.holidays.forDay(
      companyId,
      date,
      [...people.values()].flatMap((p) => (p.employee ? [p.employee] : [])),
    );

    return [...people.entries()]
      .map(([key, p]) => ({
        key,
        device_pin: p.pin,
        holiday: (p.employee && holidayFor.get(p.employee.id)) ?? null,
        employee: p.employee && {
          id: p.employee.id,
          code: p.employee.employee_id,
          name: `${p.employee.first_name} ${p.employee.last_name}`,
          department: p.employee.department?.name ?? null,
        },
        ...summarise(p.punches),
        punches: p.punches,
      }))
      .sort((a, b) => (a.employee?.name ?? '~' + a.device_pin).localeCompare(b.employee?.name ?? '~' + b.device_pin));
  }
}
