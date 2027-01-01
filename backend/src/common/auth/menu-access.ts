import type { PrismaClient } from '@prisma/client';
import { ADMIN_ROLE, ACTIONS, Action, Resource } from './permissions';

/** What an access level allows per menu entry. The key is the address of the page. */
export type MenuValue = 'view' | 'edit';
export type Menus = Record<string, MenuValue>;

/** Whose records a custom level covers. null = the role decides. */
export const SCOPES = ['own', 'reports', 'company'] as const;
export type LevelScope = (typeof SCOPES)[number];

export const EMPLOYEES_MENU = '/hr/people/employees';
export const DIRECTORY_MENU = '/hr/people/directory';
const DAILY = '/hr/time-attendance/daily';
const MONTHLY = '/hr/time-attendance/monthly';
const ORG = '/settings/organization';
const TA = '/settings/time-attendance';

/** The module behind each menu entry that saves through the API. Only these can be given "edit". */
export const MENU_RESOURCES: Record<string, Resource> = {
  [EMPLOYEES_MENU]: 'EMPLOYEE',
  [DAILY]: 'ATTENDANCE',
  '/hr/time-attendance/templates': 'ATTENDANCE',
  '/hr/time-attendance/assign': 'ATTENDANCE',
  '/hr/time-attendance/rotations': 'ATTENDANCE',
  [`${ORG}/company`]: 'ORGANIZATION',
  [`${ORG}/company-hierarchy`]: 'ORGANIZATION',
  [`${ORG}/fiscal-year`]: 'ORGANIZATION',
  [`${ORG}/locations`]: 'ORGANIZATION',
  [`${ORG}/business-units`]: 'ORGANIZATION',
  [`${ORG}/divisions`]: 'ORGANIZATION',
  [`${ORG}/departments`]: 'ORGANIZATION',
  [`${ORG}/job-families`]: 'JOB',
  [`${ORG}/job-profile`]: 'JOB',
  [`${ORG}/skills`]: 'JOB',
  '/settings/access-level': 'USER',
  '/settings/holidays': 'HOLIDAYS',
  [`${TA}/policies`]: 'ATTENDANCE',
  [`${TA}/employees`]: 'ATTENDANCE',
  [`${TA}/devices`]: 'ATTENDANCE',
  [`${TA}/connectors`]: 'ATTENDANCE',
  '/settings/users': 'USER',
};
export const EDITABLE_MENUS = Object.keys(MENU_RESOURCES);

/** Menu entries that only show data, and the module they read. */
export const MENU_READS: Record<string, Resource> = { ...MENU_RESOURCES, [MONTHLY]: 'ATTENDANCE', [`${TA}/download`]: 'ATTENDANCE' };

/** Names and structure that every page needs (own record, company picker, lists). Row scoping still applies. */
const SHARED_READS: Resource[] = ['ORGANIZATION', 'JOB', 'EMPLOYEE'];

interface Rule {
  path: RegExp;
  /** Menus that may change this. */
  edit: string[];
  /** Menus that may read this, when not every menu of the module may. */
  view?: string[];
}

const inOrg = (name: string, ...edit: string[]): Rule => ({ path: new RegExp(`^/organizations/[^/]+/${name}(/|$)`), edit });

/** First match wins, so the more specific addresses come first. */
const RULES: Rule[] = [
  { path: /^\/directory\/(people|org-chart)(\/|$)/, edit: [], view: [DIRECTORY_MENU] },
  { path: /^\/attendance\/daily\/month(\/|$)/, edit: [], view: [MONTHLY, DAILY] },
  { path: /^\/attendance\/daily(\/|$)/, edit: [DAILY], view: [DAILY, MONTHLY] },
  { path: /^\/attendance\/(policy|break-policies)(\/|$)/, edit: [`${TA}/policies`] },
  { path: /^\/attendance\/shift-templates(\/|$)/, edit: ['/hr/time-attendance/templates'] },
  { path: /^\/attendance\/rotations(\/|$)/, edit: ['/hr/time-attendance/rotations'] },
  { path: /^\/attendance\/devices(\/|$)/, edit: [`${TA}/devices`] },
  { path: /^\/attendance\/enrollments(\/|$)/, edit: [`${TA}/employees`] },
  { path: /^\/attendance\/connectors(\/|$)/, edit: [`${TA}/connectors`] },
  { path: /^\/attendance(\/|$)/, edit: ['/hr/time-attendance/assign'] },
  { path: /^\/holidays(\/|$)/, edit: ['/settings/holidays'] },
  { path: /^\/(employees|employee-drafts|add-employee-form)(\/|$)/, edit: [EMPLOYEES_MENU] },
  { path: /^\/access-levels(\/|$)/, edit: ['/settings/access-level'] },
  { path: /^\/(users|roles)(\/|$)/, edit: ['/settings/users'] },
  inOrg('fiscal-years', `${ORG}/fiscal-year`),
  inOrg('locations', `${ORG}/locations`),
  inOrg('business-units', `${ORG}/business-units`),
  inOrg('divisions', `${ORG}/divisions`),
  inOrg('departments', `${ORG}/departments`),
  inOrg('job-families', `${ORG}/job-families`),
  inOrg('job-profiles', `${ORG}/job-profile`),
  inOrg('skills', `${ORG}/skills`),
  inOrg('companies', `${ORG}/company`, `${ORG}/company-hierarchy`),
  { path: /^\/departments(\/|$)/, edit: [`${ORG}/departments`] },
  { path: /^\/organizations(\/[^/]+)?\/?$/, edit: [`${ORG}/company`] },
];

/**
 * Whether the menus allow this API call. undefined = the menus say nothing about it,
 * so the normal permission check decides.
 */
export function menuAllows(menus: Menus, path: string, action: Action): boolean | undefined {
  // Express matches addresses without regard to case, so this has to as well.
  const rule = RULES.find((r) => r.path.test(path.toLowerCase()));
  if (!rule) return undefined;
  if (action === 'READ') return rule.view ? rule.view.some((key) => key in menus) : undefined;
  return rule.edit.some((key) => menus[key] === 'edit');
}

/** The module permissions that follow from the menus, in place of those of the role. */
export function menuPermissions(menus: Menus, rolePermissions: string[]): string[] {
  const granted = new Set(rolePermissions.filter((p) => SHARED_READS.some((r) => p === `${r}:READ`)));
  for (const [key, value] of Object.entries(menus)) {
    const resource = MENU_READS[key];
    if (!resource) continue;
    for (const action of value === 'edit' ? ACTIONS : (['READ'] as const)) granted.add(`${resource}:${action}`);
  }
  return [...granted];
}

export const parseMenus = (text: string | null | undefined): Menus | null => (text ? JSON.parse(text) : null);

interface UserWithRoles {
  employee_id: string | null;
  roles: { name: string; permissions: { resource: string; action: string }[] }[];
}

/**
 * What a login may do: its roles, unless its access level has menus set up.
 * Administrators are never limited, so nobody can lock everyone out. The default level
 * applies only to plain employees, so HR staff in no level keep their role.
 */
export async function effectiveAccess(prisma: PrismaClient, user: UserWithRoles) {
  const roles = user.roles.map((r) => r.name);
  const permissions = [...new Set(user.roles.flatMap((r) => r.permissions.map((p) => `${p.resource}:${p.action}`)))];
  const byRole = { roles, permissions, menus: null as Menus | null, level_scope: null as LevelScope | null };
  if (roles.includes(ADMIN_ROLE) || !user.employee_id) return byRole;

  const member = await prisma.accessLevelMember.findUnique({ where: { employee_id: user.employee_id }, include: { level: true } });
  const level = member?.level ?? (roles.every((r) => r === 'Employee') ? await prisma.accessLevel.findFirst({ where: { is_default: true } }) : null);
  if (!level) return byRole;
  const menus = parseMenus(level.menus);
  return {
    roles,
    permissions: menus ? menuPermissions(menus, permissions) : permissions,
    menus,
    level_scope: level.type === 'custom' ? (level.scope as LevelScope | null) : null,
  };
}
