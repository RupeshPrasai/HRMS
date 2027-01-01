'use client';

import TemporaryPassword from '@/components/TemporaryPassword';
import { useCallback, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { can, useAuthStore } from '@/stores/authStore';
import ActionButtons from '@/components/ActionButtons';
import { showToast } from '@/components/Toast';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import UserActivity, { type UserDetail } from '@/components/UserActivity';
import EyeButton from '@/components/EyeButton';
import PasswordStrength from '@/components/PasswordStrength';
import SearchSelect from '@/components/SearchSelect';
import LevelSelect, { type Level } from '@/components/LevelSelect';

interface UserRow {
  id: string;
  username: string;
  email: string;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  employee_id: string | null;
  is_active: boolean;
  last_login: string | null;
  roles: string[];
}
interface EmployeeOption { id: string; employee_id: string; first_name: string; middle_name: string | null; last_name: string; email: string }

const EMPTY = { username: '', email: '', password: '', confirm: '', generate: false, change_password: false, first_name: '', middle_name: '', last_name: '', employee_id: '', level_id: '', roles: ['Employee'], is_active: true, must_change_password: true, deactivation_reason: '' };
/** 16 characters, like the ones the server generates. */
const randomPassword = () =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12)))).replace(/\+/g, '-').replace(/\//g, '_');
const input = 'w-full px-3 py-2 border border-gray-400 rounded-lg bg-white text-sm text-gray-900 outline-none focus:ring-2 focus:ring-indigo-600 disabled:opacity-60';
const card = 'bg-white border border-gray-200 rounded-xl p-6';
const label = 'mb-1 block text-xs font-semibold text-gray-700';

/** One titled block of the user form. */
const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <section className="rounded-xl border border-gray-200 p-5">
    <h4 className="header-text text-sm font-bold">{title}</h4>
    {hint && <p className="text-xs text-gray-500">{hint}</p>}
    <div className="mt-4 grid grid-cols-1 sm:grid-cols-6 gap-x-4 gap-y-4 items-start">{children}</div>
  </section>
);
const half = 'sm:col-span-3';
const third = 'sm:col-span-2';
export default function UsersPage() {
  const me = useAuthStore((s) => s.user);
  const [temporary, setTemporary] = useState<{ username: string; password: string; mustChange: boolean } | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  /** null = form closed, 'new' = creating, otherwise the user being edited. */
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [levels, setLevels] = useState<Level[]>([]);
  const dialog = useConfirmDialog();
  /** The pop-up is open read-only. */
  const [viewing, setViewing] = useState(false);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    try {
      const [u, e, l] = await Promise.all([
        apiClient.getUsers(), apiClient.getEmployees(), apiClient.getAccessLevels(),
      ]);
      setLevels(l.data);
      setUsers(u.data);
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

  const view = async (user: UserRow) => {
    open(user);
    setViewing(true);
    try {
      setDetail((await apiClient.getUser(user.id)).data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load the history of this user'));
    }
  };

  const open = (user?: UserRow) => {
    setViewing(false);
    setDetail(null);
    setError('');
    setShown({});
    setEditing(user?.id ?? 'new');
    setForm(user
      ? { username: user.username, email: user.email, password: '', confirm: '', generate: false, change_password: false, level_id: '', first_name: user.first_name ?? '', middle_name: user.middle_name ?? '',
          last_name: user.last_name ?? '', employee_id: user.employee_id ?? '', roles: user.roles,
          is_active: user.is_active, must_change_password: true, deactivation_reason: '' }
      : EMPTY);
  };

  // The role is the employee's access level. Levels only hold employees, so an unlinked login has none.
  const currentLevel = levels.find((l) => l.member_ids.includes(form.employee_id));
  const level = form.employee_id ? levels.find((l) => l.id === form.level_id) ?? currentLevel : undefined;

  /** Asks before an account is switched on or off. */
  const confirmStatus = (username: string, active: boolean, action: () => Promise<void>) =>
    dialog.confirm({
      title: active ? 'Activate user' : 'Deactivate user',
      message: active
        ? `Activate ${username}? They will be able to sign in again.`
        : `Deactivate ${username}? They will be signed out and cannot sign in.`,
      confirmText: active ? 'Activate' : 'Deactivate',
      isDangerous: !active,
    }, action);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || viewing) return;
    const invite = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'invite';
    const before = users.find((u) => u.id === editing);
    if (before && before.is_active !== form.is_active) confirmStatus(before.username, form.is_active, () => persist(invite));
    else persist(invite);
  };

  const persist = async (invite: boolean) => {
    const { username, password, confirm: repeat, generate, change_password, level_id, must_change_password, ...rest } = form;
    if (settingPassword && !generate && password !== repeat) return setError('The two passwords do not match');
    const moved = !!level && level.id !== currentLevel?.id;
    // Admin, HR and other roles stay as they are; only Employee and Manager follow the level.
    if (level && (editing === 'new' || moved)) {
      rest.roles = [...rest.roles.filter((r) => r !== 'Employee' && r !== 'Manager'), level.type === 'manager' ? 'Manager' : 'Employee'];
    }
    let invited: { email: string; sent: boolean } | undefined;
    setSaving(true);
    const ok = await run(async () => {
      // A password, and an invitation carrying it, go along only when one is being set.
      const signIn = settingPassword ? { password, must_change_password, invite } : {};
      const { data } = editing === 'new'
        ? await apiClient.createUser({ ...rest, username, ...signIn })
        : await apiClient.updateUser(editing!, { ...rest, ...signIn });
      if (settingPassword) setTemporary({ username: data.username, password, mustChange: must_change_password });
      if (signIn.invite) invited = { email: data.email, sent: data.invite_sent };
    });
    setSaving(false);
    if (!ok) return;
    setEditing(null);
    const before = users.find((u) => u.id === editing);
    const done = !before ? 'created' : before.is_active === form.is_active ? 'updated' : form.is_active ? 'activated' : 'deactivated';
    showToast(`User "${username}" ${done}`, 'success');
    // Done after closing, so a failure here does not invite creating the same user twice.
    if (moved) await run(() => apiClient.setAccessLevelMembers(level.id, [form.employee_id]));
    if (invited?.sent) showToast(`Invitation emailed to ${invited.email}`, 'success');
    else if (invited) setError(`The user was saved, but the email to ${invited.email} could not be sent. Give them the password yourself.`);
  };

  /** 'asha.rai' from the record's names. */
  const usernameFor = (e?: EmployeeOption) =>
    e ? [e.first_name, e.last_name].map((n) => n.trim().toLowerCase().replace(/\s+/g, '')).join('.') : '';

  /** The server enforces the same rules. */
  const mayChange = (u: UserRow) => can(me, 'USER:UPDATE') && (!!me?.roles?.includes('Admin') || !u.roles.includes('Admin'));
  const target = users.find((u) => u.id === editing);
  const self = !!target && target.id === me?.id;
  /** Always for a new user; for an existing one only when asked. Your own is changed elsewhere. */
  const settingPassword = !viewing && (editing === 'new' || (!self && form.change_password));

  const setStatus = (u: UserRow, active: boolean) =>
    confirmStatus(u.username, active, async () => {
      if (await run(() => apiClient.updateUser(u.id, { is_active: active }))) {
        showToast(`User "${u.username}" ${active ? 'activated' : 'deactivated'}`, 'success');
      }
    });
  const signOutEverywhere = (u: UserRow) =>
    dialog.confirm({
      title: 'Sign out of all sessions',
      message: `Sign ${u.username} out on every device?`,
      confirmText: 'Sign out',
      isDangerous: true,
    }, async () => {
      if (!(await run(() => apiClient.signOutUser(u.id)))) return;
      setDetail((d) => d && { ...d, sessions: [] });
      showToast(`${u.username} was signed out of all sessions`, 'success');
    });

  const employeeName = (e?: EmployeeOption) => (e ? `${e.first_name} ${e.last_name} (${e.employee_id})` : 'Not linked');

  const pickEmployee = (id: string) => setForm((f) => {
    const next = { ...f, employee_id: id, level_id: '' };
    // An existing login keeps its own details when it is linked or unlinked.
    if (editing !== 'new') return next;
    const record = employees.find((e) => e.id === id);
    const previous = employees.find((e) => e.id === f.employee_id);
    if (!record && !previous) return next;
    return {
      ...next,
      first_name: record?.first_name ?? '',
      middle_name: record?.middle_name ?? '',
      last_name: record?.last_name ?? '',
      email: record?.email ?? '',
      // A username typed by hand is left alone.
      username: !f.username || f.username === usernameFor(previous) ? usernameFor(record) : f.username,
    };
  });

  if (loading) return <p className="text-sm text-gray-500">Loading...</p>;

  type TextKey = 'deactivation_reason' | 'username' | 'email' | 'password' | 'confirm' | 'first_name' | 'middle_name' | 'last_name';
  const text = (title: string, key: TextKey, span: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={`block ${span}`}>
      <span className={label}>{title}{props.required && <span aria-hidden className="text-red-600"> *</span>}</span>
      <span className="relative block">
        <input className={`${input} ${props.type === 'password' ? 'pr-11' : ''}`} value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props}
          type={props.type === 'password' && shown[key] ? 'text' : props.type} />
        {props.type === 'password' && (
          <span className="absolute inset-y-0 right-1 flex items-center">
            <EyeButton shown={!!shown[key]} onClick={() => setShown({ ...shown, [key]: !shown[key] })} />
          </span>
        )}
      </span>
    </label>
  );
  const password = { type: 'password', autoComplete: 'new-password', required: true, minLength: 8, maxLength: 72 };

  return (
    <div className="space-y-6">
      {error && !editing && <p className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</p>}

      {temporary && <TemporaryPassword {...temporary} onClose={() => setTemporary(null)} />}

      <section className={card}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Users</h2>
          {can(me, 'USER:CREATE') && (
            <button onClick={() => open()} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold">Add user</button>
          )}
        </div>

        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}>
          <form onSubmit={save} role="dialog" aria-modal="true" aria-label={viewing ? 'View user' : editing === 'new' ? 'Create user' : 'Edit user'}
            className="w-full max-w-4xl max-h-full flex flex-col overflow-hidden bg-white rounded-2xl shadow-2xl">
            <div className="header-banner flex items-center justify-between gap-4 px-6 py-4 text-white">
              <div>
                <h3 className="text-xl font-bold">{viewing ? 'View User' : editing === 'new' ? 'Create User' : 'Edit User'}</h3>
                <p className="text-sm opacity-90">
                  {viewing ? `Account of ${form.username}.` : editing === 'new' ? 'Give someone a login to the system.' : `Update the account of ${form.username}.`}
                </p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setEditing(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 hover:bg-white/30">✕</button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4">
              {/* The page's own message is hidden behind the pop-up. */}
              {error && <p role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</p>}

              {/* Viewing shows the same form, switched off as a whole. */}
              <fieldset disabled={viewing} className="min-w-0 space-y-4">
              <Section title="Employee" hint={viewing ? undefined : 'Choosing a record fills in the details below.'}>
                <div className={half}>
                  <span className={label}>Employee Record</span>
                  <SearchSelect key={editing} name="Employee Record" autoFocus={editing === 'new'} value={form.employee_id} onChange={pickEmployee}
                    display={employeeName(employees.find((e) => e.id === form.employee_id))}
                    groups={[{ options: [{ id: '', label: 'Not linked' }, ...employees.map((e) => {
                      const taken = users.some((u) => u.employee_id === e.id && u.id !== editing);
                      return { id: e.id, label: `${employeeName(e)}${taken ? ' - already has a login' : ''}`, disabled: taken };
                    })] }]} />
                </div>
                <div className={half}>
                  <span className={label}>Role</span>
                  <LevelSelect key={editing} levels={levels} value={level} disabled={!form.employee_id}
                    placeholder={form.employee_id ? 'No access level' : 'Choose an employee record first'}
                    onChange={(level_id) => setForm({ ...form, level_id })} />
                </div>
              </Section>

              <Section title="Personal details">
                {text('First Name', 'first_name', third)}
                {text('Middle Name', 'middle_name', third)}
                {text('Last Name', 'last_name', third)}
              </Section>

              <Section title="Sign-in details">
                {text('User Name', 'username', half, { required: true, minLength: 3, disabled: editing !== 'new' })}
                {text('Email', 'email', half, { required: true, type: 'email' })}
                {editing !== 'new' && !self && !viewing && (
                  <label className="sm:col-span-6 flex items-center gap-2 text-sm text-gray-900">
                    <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={form.change_password}
                      onChange={(e) => setForm({ ...form, change_password: e.target.checked, generate: false, password: '', confirm: '' })} />
                    Set a new password
                  </label>
                )}
                {settingPassword && (
                  <>
                    {/* Not a <label> around the text: only a click on the box itself may change it. */}
                    <div className="sm:col-span-6 flex items-center gap-2 text-sm text-gray-900">
                      <input type="checkbox" aria-label="Generate Random Password" className="h-4 w-4 accent-indigo-600" checked={form.generate}
                        onChange={(e) => setForm({ ...form, generate: e.target.checked, password: e.target.checked ? randomPassword() : '', confirm: '' })} />
                      <span>Generate Random Password</span>
                    </div>
                    {form.generate ? (
                      text('Generated Password', 'password', half, { type: 'password', readOnly: true })
                    ) : (
                      <>
                        {text('New Password', 'password', half, password)}
                        {text('New Password Verify', 'confirm', half, password)}
                        <div className="sm:col-span-6 space-y-2">
                          <PasswordStrength password={form.password} />
                          <p className="text-xs text-gray-500">Between 8 and 72 characters.</p>
                        </div>
                      </>
                    )}
                    <label className="sm:col-span-6 flex items-center gap-2 text-sm text-gray-900">
                      <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={form.must_change_password}
                        onChange={(e) => setForm({ ...form, must_change_password: e.target.checked })} />
                      Require password change at first sign in
                    </label>
                  </>
                )}
              </Section>

              <Section title="Account status" hint="An inactive user cannot sign in.">
                <label className={`block ${half}`}>
                  <span className={label}>Status</span>
                  <select className={input} disabled={self} value={form.is_active ? 'active' : 'inactive'}
                    onChange={(e) => setForm({ ...form, is_active: e.target.value === 'active' })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                {target?.is_active && !form.is_active && text('Reason (optional)', 'deactivation_reason', half, { maxLength: 300 })}
                {!viewing && target && !self && mayChange(target) && (
                  <div className="sm:col-span-6">
                    <button type="button" onClick={() => signOutEverywhere(target)}
                      className="px-4 py-2 border border-red-300 bg-white text-red-700 rounded-full text-sm font-semibold hover:bg-red-50">
                      Sign out of all sessions
                    </button>
                    <p className="mt-1 text-xs text-gray-500">Takes effect at once, on every device. It does not change the password.</p>
                  </div>
                )}
              </Section>
              </fieldset>

              {viewing && !detail && !error && <p className="text-sm text-gray-500">Loading history...</p>}
              {viewing && detail && (
                <UserActivity user={detail} showActivity={!!me?.roles?.includes('Admin')}
                  onSignOut={target && !self && mayChange(target) ? () => signOutEverywhere(target) : undefined} />
              )}
            </div>

            {/* OK comes first in the code so that Enter does not send an email; the row is shown reversed. */}
            <div className="flex flex-row-reverse items-center gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
              {/* The keys keep React from turning the clicked Edit button into OK, which would save at once. */}
              {viewing ? (
                target && mayChange(target) && (
                  <button key="edit" type="button" onClick={() => setViewing(false)}
                    className="px-8 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-sm font-semibold">Edit</button>
                )
              ) : (
                <button key="ok" disabled={saving} className="px-8 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full text-sm font-semibold disabled:opacity-50">OK</button>
              )}
              {settingPassword && (
                <button key="invite" value="invite" disabled={saving || !form.is_active} className="px-6 py-2 border border-indigo-600 bg-white header-text rounded-full text-sm font-semibold hover:bg-indigo-50 disabled:opacity-50">Invite User</button>
              )}
              <button key="close" type="button" onClick={() => setEditing(null)} className="px-4 py-2 header-text text-sm font-semibold hover:underline">{viewing ? 'Close' : 'Cancel'}</button>
            </div>
          </form>
          </div>
        )}

        <ConfirmDialog isOpen={dialog.isOpen} options={dialog.options} onConfirm={dialog.handleConfirm} onCancel={dialog.handleCancel} />

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b">
              <th className="py-2">User</th><th>Email</th><th>Roles</th><th>Last login</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="py-2"><div className="font-semibold text-gray-900">{u.username}</div></td>
                <td>{u.email}</td>
                <td>{u.roles.join(', ')}</td>
                <td>{u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}</td>
                <td>
                  <select aria-label={`Status of ${u.username}`} disabled={u.id === me?.id || !mayChange(u)}
                    value={u.is_active ? 'active' : 'inactive'} onChange={(e) => setStatus(u, e.target.value === 'active')}
                    className={`px-2 py-1 border border-gray-300 rounded-lg bg-white text-sm font-semibold disabled:opacity-60 ${u.is_active ? 'text-green-700' : 'text-red-700'}`}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </td>
                <td className="text-right whitespace-nowrap">
                  {can(me, 'USER:UPDATE') && (
                    <>
                      <span><ActionButtons onView={() => view(u)} onEdit={() => open(u)} /></span>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

    </div>
  );
}
