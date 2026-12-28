'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { can, useAuthStore } from '@/stores/authStore';
import ActionButtons from '@/components/ActionButtons';

interface UserRow {
  id: string;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  employee_id: string | null;
  is_active: boolean;
  last_login: string | null;
  roles: string[];
  employee: { code: string; name: string } | null;
}
interface RoleRow { id: string; name: string; description: string | null; permissions: string[] }
interface RoleData { resources: string[]; actions: string[]; roles: RoleRow[] }
interface EmployeeOption { id: string; employee_id: string; first_name: string; last_name: string }

const EMPTY = { username: '', email: '', password: '', first_name: '', last_name: '', employee_id: '', roles: ['Employee'] };
const input = 'mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500';
const card = 'bg-white border border-gray-200 rounded-xl p-6';

export default function UsersPage() {
  const me = useAuthStore((s) => s.user);
  const isAdmin = !!me?.roles?.includes('Admin');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roleData, setRoleData] = useState<RoleData | null>(null);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  /** null = form closed, 'new' = creating, otherwise the user being edited. */
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [u, r, e] = await Promise.all([apiClient.getUsers(), apiClient.getRoles(), apiClient.getEmployees()]);
      setUsers(u.data);
      setRoleData(r.data);
      setEmployees(e.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load users'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save'));
      return false;
    }
  };

  const open = (user?: UserRow) => {
    setError('');
    setEditing(user?.id ?? 'new');
    setForm(user
      ? { username: user.username, email: user.email, password: '', first_name: user.first_name ?? '',
          last_name: user.last_name ?? '', employee_id: user.employee_id ?? '', roles: user.roles }
      : EMPTY);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { username, password, ...rest } = form;
    const ok = await run(() => editing === 'new'
      ? apiClient.createUser({ ...rest, username, password })
      : apiClient.updateUser(editing!, { ...rest, ...(password ? { password } : {}) }));
    if (ok) setEditing(null);
  };

  const toggleRole = (name: string) =>
    setForm((f) => ({ ...f, roles: f.roles.includes(name) ? f.roles.filter((r) => r !== name) : [...f.roles, name] }));

  const togglePermission = (role: RoleRow, permission: string) => {
    const next = role.permissions.includes(permission)
      ? role.permissions.filter((p) => p !== permission)
      : [...role.permissions, permission];
    run(() => apiClient.setRolePermissions(role.id, next));
  };

  if (loading) return <p className="text-sm text-gray-500">Loading...</p>;

  const text = (label: string, key: 'username' | 'email' | 'password' | 'first_name' | 'last_name', props: object = {}) => (
    <label className="text-sm font-medium text-gray-700">
      {label}
      <input className={input} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </label>
  );

  return (
    <div className="space-y-6">
      {error && <p className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</p>}

      <section className={card}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Users</h2>
          {can(me, 'USER:CREATE') && (
            <button onClick={() => open()} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold">Add user</button>
          )}
        </div>

        {editing && (
          <form onSubmit={save} className="mb-6 border border-indigo-100 bg-indigo-50/40 rounded-lg p-4 grid grid-cols-2 gap-4">
            {text('Username', 'username', { required: true, minLength: 3, disabled: editing !== 'new' })}
            {text('Email', 'email', { required: true, type: 'email' })}
            {text('First name', 'first_name')}
            {text('Last name', 'last_name')}
            {text(editing === 'new' ? 'Password' : 'New password (blank = keep)', 'password',
              { type: 'password', autoComplete: 'new-password', minLength: 8, maxLength: 72, required: editing === 'new' })}
            <label className="text-sm font-medium text-gray-700">
              Employee record
              <select className={input} value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">Not linked</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.first_name} {e.last_name} ({e.employee_id})</option>
                ))}
              </select>
            </label>
            <fieldset className="col-span-2 text-sm">
              <legend className="font-medium text-gray-700 mb-1">Roles</legend>
              {roleData?.roles.filter((r) => isAdmin || r.name !== 'Admin').map((r) => (
                <label key={r.id} className="inline-flex items-center gap-2 mr-4">
                  <input type="checkbox" checked={form.roles.includes(r.name)} onChange={() => toggleRole(r.name)} />
                  {r.name}
                </label>
              ))}
            </fieldset>
            <div className="col-span-2 flex gap-2">
              <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold">Save</button>
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm">Cancel</button>
            </div>
          </form>
        )}

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b">
              <th className="py-2">User</th><th>Employee</th><th>Roles</th><th>Last login</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="py-2"><div className="font-semibold text-gray-900">{u.username}</div><div className="text-gray-500">{u.email}</div></td>
                <td>{u.employee ? `${u.employee.name} (${u.employee.code})` : '—'}</td>
                <td>{u.roles.join(', ')}</td>
                <td>{u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}</td>
                <td className={u.is_active ? 'text-green-700' : 'text-red-700'}>{u.is_active ? 'Active' : 'Inactive'}</td>
                <td className="text-right whitespace-nowrap">
                  {can(me, 'USER:UPDATE') && (
                    <>
                      <span className="mr-3"><ActionButtons onEdit={() => open(u)} /></span>
                      {u.id !== me?.id && (
                        <button onClick={() => run(() => apiClient.updateUser(u.id, { is_active: !u.is_active }))} className="text-gray-700 font-semibold">
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {roleData && (
        <section className={card}>
          <h2 className="text-xl font-bold text-gray-900">Role permissions</h2>
          <p className="text-sm text-gray-500 mb-4">
            R = read, C = create, U = update, D = delete. {isAdmin ? 'Changes apply immediately.' : 'Only an administrator can change these.'}
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="py-2">Role</th>
                {roleData.resources.map((r) => <th key={r}>{r}</th>)}
              </tr>
            </thead>
            <tbody>
              {roleData.roles.map((role) => (
                <tr key={role.id} className="border-b last:border-0">
                  <td className="py-2"><div className="font-semibold">{role.name}</div><div className="text-gray-500 text-xs">{role.description}</div></td>
                  {roleData.resources.map((resource) => (
                    <td key={resource} className="whitespace-nowrap">
                      {roleData.actions.map((action) => {
                        const permission = `${resource}:${action}`;
                        return (
                          <label key={action} title={permission} className="inline-flex items-center gap-1 mr-2">
                            <input
                              type="checkbox"
                              disabled={!isAdmin || role.name === 'Admin'}
                              checked={role.permissions.includes(permission)}
                              onChange={() => togglePermission(role, permission)}
                            />
                            {action[0]}
                          </label>
                        );
                      })}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
