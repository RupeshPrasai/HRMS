import { ConnectorSyncService } from './connector-sync.service';
import { localToUtc } from './local-time';

describe('localToUtc', () => {
  it('converts Nepal time', () => {
    expect(localToUtc('2026-12-30T15:50:43', 'Asia/Kathmandu')?.toISOString()).toBe('2026-12-30T10:05:43.000Z');
  });
  it('refuses a date that does not exist', () => {
    expect(localToUtc('2026-02-30T10:00:00', 'Asia/Kathmandu')).toBeNull();
  });
});

describe('ConnectorSyncService', () => {
  const device = {
    id: 'd1', company_id: 'c1', serial_number: 'SN1', timezone: 'Asia/Kathmandu',
    status: 'NEW', failed_runs: 0, punch_checkpoint: null,
  };
  const punch = { pin: '1', device_time: '2026-12-30T15:50:43', verify: 1, state: 0 };
  let prisma: any;
  let service: ConnectorSyncService;

  beforeEach(() => {
    prisma = {
      localConnector: { findUnique: jest.fn().mockResolvedValue({ id: 'k', company_id: 'c1', location_id: 'l1', status: 'ACTIVE' }) },
      attendanceDevice: { findFirst: jest.fn().mockResolvedValue(device), update: jest.fn() },
      attendanceEnrollment: {
        findMany: jest.fn().mockResolvedValue([{ device_pin: '1', employee_id: 'e1', start_date: new Date('2026-01-01'), end_date: null }]),
      },
      attendancePunch: { findMany: jest.fn().mockResolvedValue([]), createMany: jest.fn() },
      deviceSyncLog: { create: jest.fn() },
    };
    service = new ConnectorSyncService(prisma);
  });

  const sync = (extra: object = {}) =>
    service.sync('secret', { device_id: 'd1', outcome: 'OK', serial_number: 'SN1', punches: [punch], ...extra } as any);

  it('looks up the device only inside the connector company and branch', async () => {
    await sync();
    expect(prisma.attendanceDevice.findFirst.mock.calls[0][0].where).toMatchObject({ company_id: 'c1', location_id: 'l1', id: 'd1' });
  });

  it('stores a new punch for the matching employee', async () => {
    await expect(sync()).resolves.toMatchObject({ new_count: 1, duplicate_count: 0, unmatched_count: 0 });
    expect(prisma.attendancePunch.createMany.mock.calls[0][0].data[0]).toMatchObject({ employee_id: 'e1', direction: 'IN' });
  });

  it('does not store the same punch twice', async () => {
    prisma.attendancePunch.findMany.mockResolvedValue([{ dedupe_key: 'c1|d1|1|2026-12-30T10:05:43.000Z|IN' }]);
    await expect(sync()).resolves.toMatchObject({ new_count: 0, duplicate_count: 1 });
    expect(prisma.attendancePunch.createMany).not.toHaveBeenCalled();
  });

  it('stores nothing when another device answers', async () => {
    await expect(sync({ serial_number: 'OTHER' })).rejects.toThrow('serial number');
    expect(prisma.attendancePunch.createMany).not.toHaveBeenCalled();
  });

  it('refuses a revoked connector', async () => {
    prisma.localConnector.findUnique.mockResolvedValue({ status: 'REVOKED' });
    await expect(sync()).rejects.toThrow('not authorised');
  });
});
