import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';

export const AUDIENCES = ['Everyone', 'Admin', 'HR', 'Manager', 'Payroll'] as const;
export type Audience = (typeof AUDIENCES)[number];

export const FIELD_GROUPS = [
  { title: 'Basic Information', fields: [['location', 'Location'], ['mobile', 'Mobile Phone'], ['email', 'Work Email'], ['workExt', 'Work Ext.'], ['workPhone', 'Work Phone']] },
  { title: 'Job Information', fields: [['department', 'Department'], ['directReports', 'Direct Reports'], ['division', 'Division'], ['manager', 'Manager']] },
  { title: 'Social Networks', fields: [['facebook', 'Facebook URL'], ['linkedin', 'LinkedIn URL'], ['twitter', 'Twitter Feed']] },
] as const;
export type DirectoryField = (typeof FIELD_GROUPS)[number]['fields'][number][0];

export interface DirectoryConfig {
  orgChartEnabled: boolean;
  orgChartAudience: Audience;
  directoryEnabled: boolean;
  directoryAudience: Audience;
  fields: Record<DirectoryField, boolean>;
}
export type DirectorySettings = DirectoryConfig & { canViewDirectory: boolean; canViewOrgChart: boolean };

/** Fired after saving, so open menus pick up the change. */
export const DIRECTORY_CHANGED = 'directory:changed';

/** null while loading or when the settings cannot be read: nothing is shown until they are known. */
export function useDirectorySettings() {
  const [settings, setSettings] = useState<DirectorySettings | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const load = () =>
      apiClient.getDirectorySettings().then((r) => { setSettings(r.data); setFailed(false); }).catch(() => setFailed(true));
    load();
    window.addEventListener(DIRECTORY_CHANGED, load);
    return () => window.removeEventListener(DIRECTORY_CHANGED, load);
  }, []);
  return { settings, failed };
}
