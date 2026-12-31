import { tagsForWrite } from './invalidation';

describe('cache invalidation', () => {
  it('a heartbeat only touches connector status', () => {
    expect(tagsForWrite('LocalConnector', 'update', { last_heartbeat_at: new Date(), last_ip: 'x' })).toEqual(['connector-status']);
  });
  it('a revoke or a device edit touches the record itself', () => {
    expect(tagsForWrite('LocalConnector', 'update', { status: 'REVOKED' })).toEqual(['connectors']);
    expect(tagsForWrite('AttendanceDevice', 'update', { last_sync_at: 1, status: 'OK' })).toEqual(['devices']);
  });
  it('new punches and new PINs are picked up', () => {
    expect(tagsForWrite('AttendancePunch', 'createMany', [])).toEqual(['punches']);
    expect(tagsForWrite('AttendanceEnrollment', 'delete', undefined)).toEqual(['enrollments']);
  });
  it('reads and unrelated models change nothing', () => {
    expect(tagsForWrite('AttendancePunch', 'findMany', {})).toEqual([]);
    expect(tagsForWrite('AuditLog', 'create', {})).toEqual([]);
  });
});
