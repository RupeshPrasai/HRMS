import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { cached } from '@/common/cache/cache';
import { sealSecret } from '@/common/crypto/secret-box';
import { isValidIpList } from './push/allowed-ips';
import { healthOf } from './device-health';
import { DEVICE_DEFAULTS, policyOn } from './policy';
import { DEFAULT_TIMEZONE, utcToLocal } from './local-day';
import { CreateAttendanceDeviceDto, UpdateAttendanceDeviceDto } from './dto';

/** Never returned to the client: the sealed comm key. Clients see only whether one is set. */
function publicDevice<T extends { comm_key_encrypted: string | null }>(device: T) {
  const { comm_key_encrypted, ...rest } = device;
  return { ...rest, comm_key_set: comm_key_encrypted !== null };
}

function assertTimezone(tz: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
  } catch {
    throw new BadRequestException(`Unknown timezone: ${tz}`);
  }
}

/** Push identifies a device by serial number and checks where it comes from, so it needs both. */
function assertPush(allowedIps: string | null | undefined, serial: string | null | undefined) {
  if (!allowedIps?.trim()) return;
  if (!isValidIpList(allowedIps)) throw new BadRequestException('Allowed IPs must be addresses or ranges, such as 203.0.113.7 or 198.51.100.0/24');
  if (!serial?.trim()) throw new BadRequestException('Enter the device serial number to allow direct push');
}

@Injectable()
export class AttendanceDeviceService {
  constructor(private prisma: PrismaService) {}

  /** Read every time, not cached: health depends on the clock and the latest contact. */
  async findAll(companyId?: string) {
    const where = companyId ? { company_id: companyId } : undefined;
    const [devices, versions] = await Promise.all([
      this.prisma.attendanceDevice.findMany({
        where,
        orderBy: [{ company_id: 'asc' }, { name: 'asc' }],
        include: { location: { select: { id: true, name: true } } },
      }),
      this.prisma.attendancePolicy.findMany({ where }),
    ]);
    const today = utcToLocal(new Date(), DEFAULT_TIMEZONE).date;
    return devices.map((device) => {
      const rules = policyOn(versions.filter((v) => v.company_id === device.company_id), today) ?? DEVICE_DEFAULTS;
      return {
        ...publicDevice(device),
        health: healthOf(device, rules),
        clock_wrong: device.clock_offset_seconds !== null && Math.abs(device.clock_offset_seconds) > rules.drift_minutes * 60,
      };
    });
  }

  async findOne(id: string) {
    return cached('device', { id }, ['devices', 'device-status', 'org'], async () => {
      const device = await this.prisma.attendanceDevice.findUnique({
        where: { id },
        include: { location: { select: { id: true, name: true } } },
      });
      if (!device) throw new NotFoundException('Device not found');
      return publicDevice(device);
    });
  }

  /** A device's branch must belong to the device's own company. */
  private async assertBranch(companyId: string, locationId: string | null | undefined) {
    if (!locationId) return;
    const location = await this.prisma.location.findFirst({
      where: { id: locationId, company_id: companyId },
      select: { id: true },
    });
    if (!location) throw new BadRequestException('Branch does not belong to this company');
  }

  async create(dto: CreateAttendanceDeviceDto) {
    if (dto.timezone) assertTimezone(dto.timezone);
    await this.assertBranch(dto.company_id, dto.location_id);
    assertPush(dto.push_allowed_ips, dto.serial_number);
    const device = await this.prisma.attendanceDevice.create({
      data: {
        company_id: dto.company_id,
        location_id: dto.location_id || null,
        name: dto.name.trim(),
        ip_address: dto.ip_address.trim(),
        serial_number: dto.serial_number?.trim() || null,
        port: dto.port ?? 4370,
        comm_key_encrypted: sealSecret(dto.comm_key?.trim() || '0'),
        timezone: dto.timezone ?? 'Asia/Kathmandu',
        push_allowed_ips: dto.push_allowed_ips?.trim() || null,
        sync_interval_minutes: dto.sync_interval_minutes ?? 5,
        timeout_seconds: dto.timeout_seconds ?? 5,
        is_active: dto.is_active ?? true,
      },
      include: { location: { select: { id: true, name: true } } },
    });
    return publicDevice(device);
  }

  async update(id: string, dto: UpdateAttendanceDeviceDto) {
    if (dto.timezone) assertTimezone(dto.timezone);
    const current = await this.prisma.attendanceDevice.findUnique({ where: { id }, select: { company_id: true, serial_number: true, push_allowed_ips: true } });
    if (!current) throw new NotFoundException('Device not found');
    await this.assertBranch(current.company_id, dto.location_id);
    assertPush(dto.push_allowed_ips ?? current.push_allowed_ips, dto.serial_number ?? current.serial_number);
    const connectionChanged = dto.ip_address !== undefined || dto.port !== undefined || dto.comm_key !== undefined;
    const device = await this.prisma.attendanceDevice.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.location_id !== undefined && { location_id: dto.location_id || null }),
        ...(dto.ip_address !== undefined && { ip_address: dto.ip_address.trim() }),
        ...(dto.port !== undefined && { port: dto.port }),
        ...(dto.serial_number !== undefined && { serial_number: dto.serial_number.trim() || null }),
        // A changed IP or key may point at a different device: the serial must be checked again.
        ...(dto.comm_key !== undefined && { comm_key_encrypted: sealSecret(dto.comm_key.trim() || '0') }),
        ...(dto.timezone !== undefined && { timezone: dto.timezone }),
        ...(dto.push_allowed_ips !== undefined && { push_allowed_ips: dto.push_allowed_ips.trim() || null }),
        ...(dto.sync_interval_minutes !== undefined && { sync_interval_minutes: dto.sync_interval_minutes }),
        ...(dto.timeout_seconds !== undefined && { timeout_seconds: dto.timeout_seconds }),
        ...(dto.is_active !== undefined && { is_active: dto.is_active }),
        // A changed address or key may reach a different device: its serial is checked again.
        ...(connectionChanged && { status: 'NEW', failed_runs: 0 }),
      },
      include: { location: { select: { id: true, name: true } } },
    });
    return publicDevice(device);
  }
}
