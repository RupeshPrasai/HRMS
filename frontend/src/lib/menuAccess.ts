// What an access level can control: every entry of the main menu and of Settings.
import type { LevelType, Menus } from '@/lib/accessLevels';
import { NAV_ITEMS } from '@/lib/mainMenu';
import { AUDIT_LOG, SETUP_MENU } from '@/lib/setupMenu';

export interface MenuEntry {
  label: string;
  href: string;
}
export interface MenuGroup {
  /** Path shown above the entries, e.g. "Settings › Organization". */
  title: string;
  /** Key of the group's icon in the Setup menus. */
  icon?: string;
  entries: MenuEntry[];
}

const EMPLOYEES = '/hr/people/employees';
const DIRECTORY = '/hr/people/directory';
const INFO = '/hr/people/info';

const mainGroups: MenuGroup[] = NAV_ITEMS.map((item) => ({
  title: item.label,
  // A copy: adding entries here must not change the sidebar's own list.
  entries: 'submenu' in item ? [...item.submenu] : [{ label: item.label, href: item.href }],
}));
mainGroups.find((g) => g.title === 'People')?.entries.push({ label: 'Company Directory', href: DIRECTORY });

// The audit log is left out: it covers every company, so only administrators open it.
const settings = SETUP_MENU.map((c) => ({ ...c, links: c.links.filter((l) => l.href !== AUDIT_LOG) }));

export const MENU_GROUPS: MenuGroup[] = [
  ...mainGroups,
  ...settings.filter((c) => !c.flat).map((c) => ({ title: `Settings › ${c.title}`, icon: c.title, entries: c.links })),
  { title: 'Settings › Other', entries: settings.filter((c) => c.flat).flatMap((c) => c.links) },
];

/** Pages that save through the API. The others can only be shown or hidden. Same list as MENU_RESOURCES in the backend. */
const EDITABLE = new Set([
  EMPLOYEES,
  ...['daily', 'templates', 'assign', 'rotations'].map((p) => `/hr/time-attendance/${p}`),
  ...['company', 'company-hierarchy', 'fiscal-year', 'locations', 'business-units', 'divisions', 'departments', 'job-families', 'job-profile', 'skills'].map(
    (p) => `/settings/organization/${p}`,
  ),
  ...['policies', 'employees', 'devices', 'connectors'].map((p) => `/settings/time-attendance/${p}`),
  '/settings/access-level',
  '/settings/holidays',
  '/settings/users',
]);
export const isEditable = (href: string) => EDITABLE.has(href);

/** Where a new level of each type starts. */
export const MENU_PRESETS: Record<LevelType, Menus> = {
  employee: { [INFO]: 'view', [DIRECTORY]: 'view' },
  manager: {
    [EMPLOYEES]: 'view',
    [DIRECTORY]: 'view',
    '/hr/time-attendance/daily': 'view',
    '/hr/time-attendance/monthly': 'view',
    '/hr/time-attendance/assign': 'view',
  },
  custom: {},
};

const ALL = [...MENU_GROUPS.flatMap((g) => g.entries.map((e) => e.href)), AUDIT_LOG];

/** The menu entry a page belongs to: the longest address that is the page or a parent of it. */
export function menuOf(pathname: string): string | undefined {
  // The company detail pages live outside /settings but belong to Company Info.
  const path = pathname.startsWith('/hr/organization/') ? '/settings/organization/company' : pathname;
  return ALL.filter((href) => path === href || path.startsWith(`${href}/`)).sort((a, b) => b.length - a.length)[0];
}
