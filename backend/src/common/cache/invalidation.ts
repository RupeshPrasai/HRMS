import type { CacheTag } from './cache';

/** Columns that change on every check-in. A write of only these leaves most cached answers valid. */
export const ROUTINE_KEYS: Record<string, string[]> = {
  LocalConnector: ['last_heartbeat_at', 'last_ip', 'version', 'machine_name'],
  AttendanceDevice: ['last_connected_at', 'last_sync_at', 'punch_checkpoint', 'failed_runs', 'online_since', 'clock_offset_seconds', 'clock_checked_at'],
};

const WRITES = ['create', 'createMany', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany'];

const TAGS: Record<string, CacheTag[]> = {
  Holiday: ['holidays'],
  AttendanceDevice: ['devices'],
  LocalConnector: ['connectors'],
  AttendancePunch: ['punches'],
  AttendanceEnrollment: ['enrollments'],
  Employee: ['people'],
  Department: ['people'],
  Location: ['org'],
  // Deleting a company removes its rows through the database, not through these models.
  Company: ['holidays', 'devices', 'connectors', 'punches', 'enrollments', 'people', 'org'],
};

const STATUS_TAG: Record<string, CacheTag> = { AttendanceDevice: 'device-status', LocalConnector: 'connector-status' };

/** Which cached data a database write makes out of date. */
export function tagsForWrite(model: string | undefined, action: string, data: unknown): CacheTag[] {
  if (!model || !WRITES.includes(action) || !TAGS[model]) return [];
  const keys = action === 'update' || action === 'updateMany' ? Object.keys((data as object) ?? {}) : [];
  if (keys.length && keys.every((k) => ROUTINE_KEYS[model]?.includes(k))) return [STATUS_TAG[model]];
  return TAGS[model];
}
