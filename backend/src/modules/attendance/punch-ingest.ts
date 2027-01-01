import type { PrismaService } from '@/common/database/prisma.service';
import { localToUtc } from './connector/local-time';
import { clockOffset } from './device-health';

/** Punch state sent by the device when the employee pressed a key. Anything else is left unknown. */
const DIRECTIONS: Record<number, string> = { 0: 'IN', 1: 'OUT' };
/** Keeps each query well inside the database's parameter limit. */
const CHUNK = 1000;

export interface RawPunch {
  pin: string;
  /** The device's local clock, "YYYY-MM-DDTHH:mm:ss". */
  device_time: string;
  verify: number;
  state: number;
}

interface Device {
  id: string;
  company_id: string;
  timezone: string;
  punch_checkpoint: Date | null;
}

const chunks = <T>(items: T[]) =>
  Array.from({ length: Math.ceil(items.length / CHUNK) }, (_, i) => items.slice(i * CHUNK, (i + 1) * CHUNK));

/**
 * Stores punches from one device, however they arrived (connector or direct push), so the same
 * punch sent both ways is kept once. Callers have no user, so every query filters by company.
 */
export async function storePunches(prisma: PrismaService, device: Device, punches: RawPunch[], { live = false } = {}) {
  const pins = [...new Set(punches.map((p) => p.pin))];
  const enrollments = pins.length
    ? (
        await Promise.all(
          chunks(pins).map((part) =>
            prisma.attendanceEnrollment.findMany({ where: { company_id: device.company_id, device_pin: { in: part } } }),
          ),
        )
      ).flat()
    : [];
  const employeeFor = (pin: string, localDay: string) =>
    enrollments.find(
      (e) =>
        e.device_pin === pin &&
        e.start_date.toISOString().slice(0, 10) <= localDay &&
        (!e.end_date || e.end_date.toISOString().slice(0, 10) >= localDay),
    )?.employee_id ?? null;

  const rows = new Map<string, any>();
  let invalid = 0;
  for (const punch of punches) {
    const at = localToUtc(punch.device_time, device.timezone);
    if (!at) {
      invalid++;
      continue;
    }
    const direction = DIRECTIONS[punch.state] ?? 'UNKNOWN';
    const key = [device.company_id, device.id, punch.pin, at.toISOString(), direction].join('|');
    rows.set(key, {
      company_id: device.company_id,
      device_id: device.id,
      employee_id: employeeFor(punch.pin, punch.device_time.slice(0, 10)),
      device_pin: punch.pin,
      punched_at: at,
      direction,
      device_code: `verify:${punch.verify},state:${punch.state}`,
      dedupe_key: key,
    });
  }

  let checkpoint = device.punch_checkpoint;
  let added = 0;
  let unmatched = 0;
  const received = new Date();
  /** The newest punch that says something about the device's clock. */
  let measured: { at: Date; offset: number } | null = null;
  for (const keys of chunks([...rows.keys()])) {
    const known = await prisma.attendancePunch.findMany({
      where: { company_id: device.company_id, dedupe_key: { in: keys } },
      select: { dedupe_key: true },
    });
    const seen = new Set(known.map((k) => k.dedupe_key));
    const fresh = keys.filter((k) => !seen.has(k)).map((k) => rows.get(k));
    if (!fresh.length) continue;
    for (const r of fresh) {
      const offset = clockOffset(r.punched_at, received, live);
      if (offset === null) continue;
      r.clock_offset_seconds = offset;
      if (!measured || r.punched_at > measured.at) measured = { at: r.punched_at, offset };
    }
    await prisma.attendancePunch.createMany({ data: fresh, skipDuplicates: true });
    added += fresh.length;
    unmatched += fresh.filter((r) => !r.employee_id).length;
    for (const r of fresh) if (!checkpoint || r.punched_at > checkpoint) checkpoint = r.punched_at;
  }

  return {
    checkpoint,
    clock: measured ? { clock_offset_seconds: measured.offset, clock_checked_at: received } : {},
    counts: {
      new_count: added,
      duplicate_count: punches.length - invalid - added,
      unmatched_count: unmatched,
      invalid_count: invalid,
    },
  };
}
