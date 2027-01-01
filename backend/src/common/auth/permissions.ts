/** Modules that can be granted. Each controller names one with @Access(). */
export const RESOURCES = ['ORGANIZATION', 'JOB', 'EMPLOYEE', 'USER', 'ATTENDANCE', 'HOLIDAYS'] as const;
export type Resource = (typeof RESOURCES)[number];

export const ACTIONS = ['READ', 'CREATE', 'UPDATE', 'DELETE'] as const;
export type Action = (typeof ACTIONS)[number];

export const ADMIN_ROLE = 'Admin';

const all = (...resources: Resource[]) => resources.flatMap((r) => ACTIONS.map((a) => `${r}:${a}`));
const read = (...resources: Resource[]) => resources.map((r) => `${r}:READ`);

/**
 * Applied when a role is first created; after that the database is the source of
 * truth, so changes made on the Users screen survive restarts. Admin is the
 * exception: it always has everything.
 */
export const DEFAULT_ROLES: Record<string, { description: string; permissions: string[] }> = {
  [ADMIN_ROLE]: { description: 'Full access to every company', permissions: all(...RESOURCES) },
  HR: {
    description: 'Manages people and structure of their own company',
    permissions: [
      ...all('EMPLOYEE', 'JOB', 'HOLIDAYS'),
      'ORGANIZATION:READ', 'ORGANIZATION:CREATE', 'ORGANIZATION:UPDATE',
      'USER:READ', 'USER:CREATE', 'USER:UPDATE',
    ],
  },
  Manager: {
    description: 'Sees their own reporting line',
    permissions: read('ORGANIZATION', 'JOB', 'EMPLOYEE', 'HOLIDAYS'),
  },
  Payroll: {
    description: 'Reads employee records of their own company',
    permissions: read('ORGANIZATION', 'JOB', 'EMPLOYEE', 'HOLIDAYS'),
  },
  Employee: {
    description: 'Sees their own record',
    permissions: read('ORGANIZATION', 'JOB', 'EMPLOYEE', 'HOLIDAYS'),
  },
};
