// Saved access levels. Stored in this browser's localStorage until the backend endpoint exists.

export type Access = 'none' | 'view' | 'edit' | 'edit-approval';
export type LevelType = 'employee' | 'manager' | 'custom';

export interface AccessLevelRecord {
  id: string;
  type: LevelType;
  name: string;
  description: string;
  /** Access per add-employee-form field key. Missing keys mean 'none'. */
  access: Record<string, Access>;
  /** Employee ids assigned to this level. */
  member_ids: string[];
  created_at: string;
}

export const LEVEL_TYPES: { type: LevelType; title: string; groupTitle: string }[] = [
  { type: 'employee', title: 'Employee Access Level', groupTitle: 'Employee Levels' },
  { type: 'manager', title: 'Manager Access Level', groupTitle: 'Manager Levels' },
  { type: 'custom', title: 'Custom Access Level', groupTitle: 'Custom Levels' },
];

export const levelTitle = (type: LevelType) => LEVEL_TYPES.find((t) => t.type === type)?.title ?? '';
export const levelGroupTitle = (type: LevelType) => LEVEL_TYPES.find((t) => t.type === type)?.groupTitle ?? '';

const STORAGE_KEY = 'access-levels.v1';

export function loadLevels(): AccessLevelRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const rows = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]') as Partial<AccessLevelRecord>[];
    // Levels saved before member_ids existed get an empty list.
    return rows.map((r) => ({ ...r, member_ids: r.member_ids ?? [], access: r.access ?? {} }) as AccessLevelRecord);
  } catch {
    return [];
  }
}

export function addLevel(input: Omit<AccessLevelRecord, 'id' | 'created_at' | 'member_ids'>): AccessLevelRecord {
  const record: AccessLevelRecord = {
    ...input,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    member_ids: [],
    created_at: new Date().toISOString(),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...loadLevels(), record]));
  return record;
}

export function setMembers(id: string, memberIds: string[]) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(loadLevels().map((l) => (l.id === id ? { ...l, member_ids: memberIds } : l))),
  );
}

export function updateLevel(id: string, changes: Pick<AccessLevelRecord, 'name' | 'description' | 'access'>) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loadLevels().map((l) => (l.id === id ? { ...l, ...changes } : l))));
}

export function removeLevel(id: string) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loadLevels().filter((l) => l.id !== id)));
}
