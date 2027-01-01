import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { isLive, onlineSince } from '../device-health';
import { RawPunch, storePunches } from '../punch-ingest';
import { isAllowedIp } from './allowed-ips';

/** How often a polling device's "last connected" time is written. */
const TOUCH_MS = 60_000;

/** One "PIN \t time \t state \t verify \t ..." line of an ATTLOG upload. */
export function parseAttLog(body: string): RawPunch[] {
  return body.split('\n').flatMap((line) => {
    const [pin, time, state, verify] = line.replace('\r', '').split('\t');
    if (!pin?.trim() || pin.length > 24 || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(time ?? '')) return [];
    return [{ pin: pin.trim(), device_time: time.replace(' ', 'T'), state: Number(state) || 0, verify: Number(verify) || 0 }];
  });
}

/**
 * Receives records a device sends by itself (ZKTeco "Cloud Server Setting").
 * The device sends no password and usually plain HTTP, so a request is accepted only when
 * its serial number belongs to an active device AND it comes from an address allowed for it.
 */
@Injectable()
export class DevicePushService {
  private readonly logger = new Logger('DevicePush');

  constructor(private prisma: PrismaService) {}

  async authorise(serial: string | undefined, ip: string | undefined) {
    const candidates = serial
      ? await this.prisma.attendanceDevice.findMany({ where: { serial_number: serial, is_active: true } })
      : [];
    const matches = candidates.filter((d) => isAllowedIp(d.push_allowed_ips, ip));
    if (matches.length !== 1) {
      // The address is logged so an administrator can see what to add to the list.
      this.logger.warn(`Refused push from ${ip} for serial ${JSON.stringify(serial?.slice(0, 64))}`);
      throw new ForbiddenException('ERROR');
    }
    return matches[0];
  }

  async touch(device: { id: string; status: string; last_connected_at: Date | null; online_since: Date | null }) {
    if (device.status === 'OK' && device.last_connected_at && Date.now() - device.last_connected_at.getTime() < TOUCH_MS) return;
    await this.prisma.attendanceDevice.update({
      where: { id: device.id },
      data: { last_connected_at: new Date(), online_since: onlineSince(device), failed_runs: 0, ...(device.status !== 'OK' && { status: 'OK' }) },
    });
  }

  async receive(device: Awaited<ReturnType<DevicePushService['authorise']>>, body: string) {
    const punches = parseAttLog(body);
    const { counts, checkpoint, clock } = await storePunches(this.prisma, device, punches, { live: isLive(device) });
    const now = new Date();
    await this.prisma.attendanceDevice.update({
      where: { id: device.id },
      data: { last_connected_at: now, online_since: onlineSince(device, now), last_sync_at: now, punch_checkpoint: checkpoint, ...clock, ...(device.status !== 'OK' && { status: 'OK' }) },
    });
    if (counts.new_count || counts.invalid_count) {
      await this.prisma.deviceSyncLog.create({
        data: { company_id: device.company_id, device_id: device.id, finished_at: now, outcome: 'OK', ...counts, checkpoint_after: checkpoint },
      });
    }
    return punches.length;
  }
}
