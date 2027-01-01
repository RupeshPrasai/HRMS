// Access levels, saved on the server.
import { apiClient } from '@/lib/api';

export type Access = 'none' | 'view' | 'edit' | 'edit-approval';
export type LevelType = 'employee' | 'manager' | 'custom';

export type MenuAccess = 'none' | 'view' | 'edit';
export type Menus = Record<string, MenuAccess>;
export type LevelScope = 'own' | 'reports' | 'company';

export interface AccessLevelRecord {
  id: string;
  type: LevelType;
  name: string;
  description: string;
  /** Access per add-employee-form field key. Missing keys mean 'none'. */
  access: Record<string, Access>;
  /** Access per page address; missing = hidden. null = this level does not control the menus. */
  menus: Menus | null;
  /** Custom levels: whose records they cover. null = the role decides. */
  scope: LevelScope | null;
  /** Employee ids assigned to this level. */
  member_ids: string[];
  /** The level of everyone who is in no other one. */
  is_default: boolean;
  created_at: string;
}

export const LEVEL_TYPES: { type: LevelType; title: string; groupTitle: string }[] = [
  { type: 'employee', title: 'Employee Access Level', groupTitle: 'Employee Levels' },
  { type: 'manager', title: 'Manager Access Level', groupTitle: 'Manager Levels' },
  { type: 'custom', title: 'Custom Access Level', groupTitle: 'Custom Levels' },
];

export const levelTitle = (type: LevelType) => LEVEL_TYPES.find((t) => t.type === type)?.title ?? '';
export const levelGroupTitle = (type: LevelType) => LEVEL_TYPES.find((t) => t.type === type)?.groupTitle ?? '';

// Where levels were kept before. They are moved to the server once, then removed here.
const STORAGE_KEY = 'access-levels.v1';

async function importBrowserLevels() {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return;
  try {
    await apiClient.importAccessLevels(JSON.parse(saved));
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Only an administrator may import; the browser copy stays until one does.
  }
}

export async function loadLevels(): Promise<AccessLevelRecord[]> {
  await importBrowserLevels();
  return (await apiClient.getAccessLevels()).data;
}

type Values = Pick<AccessLevelRecord, 'name' | 'description' | 'access' | 'menus' | 'scope'>;

export const addLevel = async (input: Values & { type: LevelType }): Promise<string> => (await apiClient.createAccessLevel(input)).data.id;
export const updateLevel = (id: string, changes: Values) => apiClient.updateAccessLevel(id, changes);
export const removeLevel = (id: string) => apiClient.deleteAccessLevel(id);
/** Moves these employees into the level, out of any other. */
export const addMembers = (id: string, employeeIds: string[]) => apiClient.setAccessLevelMembers(id, employeeIds);
