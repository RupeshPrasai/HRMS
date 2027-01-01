import { effectiveAccess, menuAllows, menuPermissions } from './menu-access';

const role = (name: string, ...permissions: string[]) => ({
  name,
  permissions: permissions.map((p) => ({ resource: p.split(':')[0], action: p.split(':')[1] })),
});
const db = (member: object | null, fallback: object | null = null) =>
  ({
    accessLevelMember: { findUnique: async () => (member ? { level: member } : null) },
    accessLevel: { findFirst: async () => fallback },
  }) as any;

describe('menuAllows', () => {
  it('lets only the menu with edit change its own records', () => {
    const menus = { '/settings/organization/departments': 'edit', '/settings/organization/divisions': 'view' } as const;
    expect(menuAllows(menus, '/organizations/o1/departments/d1', 'UPDATE')).toBe(true);
    expect(menuAllows(menus, '/organizations/o1/divisions', 'CREATE')).toBe(false);
    expect(menuAllows(menus, '/organizations/o1/locations', 'DELETE')).toBe(false);
    expect(menuAllows(menus, '/organizations/o1', 'DELETE')).toBe(false);
  });

  it('is not fooled by letter case', () => {
    expect(menuAllows({}, '/Organizations/o1/Departments', 'CREATE')).toBe(false);
    expect(menuAllows({}, '/DIRECTORY/people', 'READ')).toBe(false);
  });

  it('keeps attendance records from someone who may only see shift templates', () => {
    const menus = { '/hr/time-attendance/templates': 'view' } as const;
    expect(menuAllows(menus, '/attendance/daily', 'READ')).toBe(false);
    expect(menuAllows(menus, '/attendance/daily/month', 'READ')).toBe(false);
    expect(menuAllows(menus, '/attendance/rotations', 'READ')).toBeUndefined();
  });

  it('leaves addresses without a menu to the normal check', () => {
    expect(menuAllows({}, '/auth/me', 'READ')).toBeUndefined();
    expect(menuAllows({}, '/login-page', 'UPDATE')).toBeUndefined();
  });
});

describe('menuPermissions', () => {
  it('replaces the role permissions but keeps the reads every page needs', () => {
    const result = menuPermissions({ '/settings/holidays': 'view' }, ['EMPLOYEE:READ', 'EMPLOYEE:UPDATE', 'USER:READ']);
    expect(result.sort()).toEqual(['EMPLOYEE:READ', 'HOLIDAYS:READ']);
  });
});

describe('effectiveAccess', () => {
  const level = { type: 'custom', menus: '{"/settings/users":"view"}', scope: 'company' };

  it('never limits an administrator', async () => {
    const access = await effectiveAccess(db(level), { employee_id: 'e1', roles: [role('Admin', 'USER:DELETE')] });
    expect(access).toMatchObject({ menus: null, level_scope: null, permissions: ['USER:DELETE'] });
  });

  it('uses the level of the employee', async () => {
    const access = await effectiveAccess(db(level), { employee_id: 'e1', roles: [role('Employee')] });
    expect(access).toMatchObject({ permissions: ['USER:READ'], level_scope: 'company' });
  });

  it('changes nothing for a level without menus', async () => {
    const access = await effectiveAccess(db({ type: 'employee', menus: null, scope: null }), { employee_id: 'e1', roles: [role('Employee', 'EMPLOYEE:READ')] });
    expect(access).toMatchObject({ menus: null, permissions: ['EMPLOYEE:READ'] });
  });

  it('applies the default level to plain employees only', async () => {
    const fallback = { type: 'employee', menus: '{}', scope: null };
    expect((await effectiveAccess(db(null, fallback), { employee_id: 'e1', roles: [role('Employee')] })).menus).toEqual({});
    expect((await effectiveAccess(db(null, fallback), { employee_id: 'e1', roles: [role('HR', 'USER:READ')] })).menus).toBeNull();
  });
});
