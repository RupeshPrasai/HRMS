import { isAllowedIp, isValidIpList } from './allowed-ips';
import { DevicePushService, parseAttLog } from './device-push.service';

describe('allowed IPs', () => {
  it('allows nobody when empty', () => {
    expect(isAllowedIp(null, '203.0.113.7')).toBe(false);
    expect(isAllowedIp('', '203.0.113.7')).toBe(false);
  });
  it('matches an address or a range, also in IPv4-mapped form', () => {
    expect(isAllowedIp('203.0.113.7', '::ffff:203.0.113.7')).toBe(true);
    expect(isAllowedIp('198.51.100.0/24, 203.0.113.7', '198.51.100.42')).toBe(true);
    expect(isAllowedIp('203.0.113.7', '203.0.113.8')).toBe(false);
  });
  it('refuses bad entries and ranges that mean everyone', () => {
    expect(isValidIpList('0.0.0.0/0')).toBe(false);
    expect(isValidIpList('office')).toBe(false);
    expect(isValidIpList('203.0.113.7/24/1')).toBe(false);
  });
});

describe('device push', () => {
  const device = { serial_number: 'SN1', push_allowed_ips: '203.0.113.7' };
  const service = (rows: object[]) => new DevicePushService({ attendanceDevice: { findMany: async () => rows } } as any);

  it('reads the lines a K40 Pro sends', () => {
    expect(parseAttLog('1\t2026-12-30 15:56:24\t0\t1\t\t0\t0\t\n1\t2026-12-30 15:57:48\t255\t1\t\t0\t0\t\nrubbish\n')).toEqual([
      { pin: '1', device_time: '2026-12-30T15:56:24', state: 0, verify: 1 },
      { pin: '1', device_time: '2026-12-30T15:57:48', state: 255, verify: 1 },
    ]);
  });
  it('accepts a known serial only from an allowed address', async () => {
    await expect(service([device]).authorise('SN1', '203.0.113.7')).resolves.toBe(device);
    await expect(service([device]).authorise('SN1', '203.0.113.9')).rejects.toThrow();
    await expect(service([]).authorise('SN2', '203.0.113.7')).rejects.toThrow();
    await expect(service([device]).authorise(undefined, '203.0.113.7')).rejects.toThrow();
  });
});
