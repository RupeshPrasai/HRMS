import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { openSecret, sealSecret } from '@/common/crypto/secret-box';
import { hashSecret } from './connector.service';
import { ConnectorDeviceDto, SyncDto } from './dto/sync.dto';
import { localToUtc } from './local-time';

/** Punch state sent by the device when the employee pressed a key. Anything else is left unknown. */
const DIRECTIONS: Record<number, string> = { 0: 'IN', 1: 'OUT' };
const DEFAULT_TIMEZONE = 'Asia/Kathmandu';

interface Connector {
  id: string;
  company_id: string;
  location_id: string | null;
}

/**
 * What a registered connector may do. These calls carry no user, so the usual company
 * scope does not apply: every query here must filter by the connector's company itself.
 */
@Injectable()
export class ConnectorSyncService {
  constructor(private prisma: PrismaService) {}

  private async authenticate(credential: string): Promise<Connector> {
    const connector = await this.prisma.localConnector.findUnique({
      where: { credential_hash: hashSecret(credential) },
      select: { id: true, company_id: true, location_id: true, status: true },
    });
    if (!connector || connector.status !== 'ACTIVE') throw new UnauthorizedException('Connector is not authorised');
    return connector;
  }

  /** A connector registered for a branch sees only that branch's devices. */
  private scopeOf(connector: Connector) {
    return { company_id: connector.company_id, ...(connector.location_id && { location_id: connector.location_id }) };
  }

  /** The comm key is included because the connector needs it to log in to the device. */
  async devices(credential: string) {
    const connector = await this.authenticate(credential);
    const devices = await this.prisma.attendanceDevice.findMany({
      where: { ...this.scopeOf(connector), is_active: true },
      orderBy: { name: 'asc' },
    });
    return devices.map((d) => ({
      id: d.id,
      name: d.name,
      ip_address: d.ip_address,
      port: d.port,
      comm_key: d.comm_key_encrypted ? openSecret(d.comm_key_encrypted) : '0',
      serial_number: d.serial_number,
      sync_interval_minutes: d.sync_interval_minutes,
      timeout_seconds: d.timeout_seconds,
    }));
  }

  async addDevice(credential: string, dto: ConnectorDeviceDto) {
    const connector = await this.authenticate(credential);
    const name = dto.name.trim();
    const serial = dto.serial_number.trim();
    const clash = await this.prisma.attendanceDevice.findFirst({
      where: { company_id: connector.company_id, OR: [{ serial_number: serial }, { name }] },
      select: { name: true, serial_number: true },
    });
    if (clash) {
      throw new ConflictException(
        clash.serial_number === serial
          ? `This device is already in HRMS as "${clash.name}".`
          : `Another device is already called "${name}".`,
      );
    }
    const device = await this.prisma.attendanceDevice.create({
      data: {
        company_id: connector.company_id,
        location_id: connector.location_id,
        name,
        ip_address: dto.ip_address.trim(),
        port: dto.port,
        serial_number: serial,
        comm_key_encrypted: sealSecret(dto.comm_key?.trim() || '0'),
        timezone: DEFAULT_TIMEZONE,
      },
      select: { id: true, name: true },
    });
    return device;
  }

  /** The result of one read of a device, with any punches HRMS does not have yet. */
  async sync(credential: string, dto: SyncDto) {
    const connector = await this.authenticate(credential);
    const device = await this.prisma.attendanceDevice.findFirst({
      where: { ...this.scopeOf(connector), id: dto.device_id, is_active: true },
    });
    if (!device) throw new NotFoundException('Device not found for this connector');

    const now = new Date();
    const log = { company_id: device.company_id, device_id: device.id, finished_at: now };

    // A different device at the same address must not add punches under this one.
    const mismatch = !!(dto.outcome === 'OK' && device.serial_number && dto.serial_number !== device.serial_number);
    if (dto.outcome !== 'OK' || mismatch) {
      const outcome = mismatch ? 'SERIAL_MISMATCH' : dto.outcome;
      const status = mismatch ? 'SERIAL_MISMATCH' : dto.outcome === 'AUTH_FAILED' ? 'CHECK_COMM_KEY' : 'OFFLINE';
      await this.prisma.attendanceDevice.update({
        where: { id: device.id },
        data: { failed_runs: device.failed_runs + 1, ...(device.status !== status && { status }) },
      });
      await this.prisma.deviceSyncLog.create({
        data: { ...log, outcome, error_message: mismatch ? `Expected serial ${device.serial_number}, found ${dto.serial_number}` : dto.error },
      });
      if (mismatch) throw new BadRequestException('The serial number does not match the device saved in HRMS.');
      return { new_count: 0, duplicate_count: 0, unmatched_count: 0, invalid_count: 0 };
    }

    const enrollments = dto.punches.length
      ? await this.prisma.attendanceEnrollment.findMany({
          where: { company_id: device.company_id, device_pin: { in: [...new Set(dto.punches.map((p) => p.pin))] } },
        })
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
    for (const punch of dto.punches) {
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

    const known = rows.size
      ? await this.prisma.attendancePunch.findMany({
          where: { company_id: device.company_id, dedupe_key: { in: [...rows.keys()] } },
          select: { dedupe_key: true },
        })
      : [];
    known.forEach((k) => rows.delete(k.dedupe_key));
    const fresh = [...rows.values()];
    if (fresh.length) await this.prisma.attendancePunch.createMany({ data: fresh, skipDuplicates: true });

    const newest = fresh.reduce<Date | null>((max, r) => (!max || r.punched_at > max ? r.punched_at : max), device.punch_checkpoint);
    const counts = {
      new_count: fresh.length,
      duplicate_count: dto.punches.length - invalid - fresh.length,
      unmatched_count: fresh.filter((r) => !r.employee_id).length,
      invalid_count: invalid,
    };
    await this.prisma.attendanceDevice.update({
      where: { id: device.id },
      data: {
        last_connected_at: now,
        last_sync_at: now,
        punch_checkpoint: newest,
        failed_runs: 0,
        ...(device.status !== 'OK' && { status: 'OK' }),
        ...(!device.serial_number && dto.serial_number && { serial_number: dto.serial_number }),
      },
    });
    // Quiet reads are not logged, or the log would fill with empty rows every few minutes.
    if (fresh.length || invalid) {
      await this.prisma.deviceSyncLog.create({ data: { ...log, ...counts, outcome: 'OK', checkpoint_after: newest } });
    }
    return counts;
  }
}
