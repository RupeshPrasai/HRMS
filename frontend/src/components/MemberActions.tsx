'use client';

import { FormEvent, ReactNode, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import ManageAccessModal from '@/components/ManageAccessModal';
import { AccessLevelRecord } from '@/lib/accessLevels';

interface Props {
  employeeId: string;
  name: string;
  jobTitle?: string;
  current: AccessLevelRecord;
  levels: AccessLevelRecord[];
  noAccessCount: number;
  /** null means no access level at all. */
  onUpdateAccess: (levelId: string | null) => void;
  notify: (message: string, type: 'success' | 'error') => void;
}

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden>
    <path d={d} />
  </svg>
);

const EYE = 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z';
const LOCK_EDIT = 'M6 11h6M6 11v9h6M8 11V8a4 4 0 0 1 8 0v1M14 20l1-3 5-5 2 2-5 5-3 1z';
const KEY = 'M14 10a4 4 0 1 0-3.5 4L9 15.5V18H6.5v2.5H3V17l6.2-6.2A4 4 0 0 1 14 10zm-3-1h.01';
const PERSON_KEY = 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6 1 0 2 .1 3 .5M17 13a2.5 2.5 0 1 0 0 .1M17 15.5V21l1.5-1.5';

const round = 'flex h-8 w-10 items-center justify-center rounded-full border border-gray-400 bg-white text-gray-800 hover:border-green-800';

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 text-left">
      <div className="w-full max-w-md rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between rounded-t-xl border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h3 className="text-lg font-bold text-green-800">{title}</h3>
          <button type="button" aria-label="Close" onClick={onClose} className="text-gray-600 hover:text-gray-900">
            ✕
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export default function MemberActions({ employeeId, name, jobTitle, current, levels, noAccessCount, onUpdateAccess, notify }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialog, setDialog] = useState<'level' | 'password' | null>(null);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  // The page can be inside the Setup screen's iframe, so navigate the whole window.
  const view = () => {
    window.top!.location.href = `/hr/people/employees/${employeeId}`;
  };

  const openPassword = async () => {
    setMenuOpen(false);
    try {
      const { data } = await apiClient.getUsers();
      const user = (data as { id: string; employee_id?: string | null }[]).find((u) => u.employee_id === employeeId);
      if (!user) {
        notify(`${name} has no user account, so there is no password to reset`, 'error');
        return;
      }
      setUserId(user.id);
      setPassword('');
      setDialog('password');
    } catch (err) {
      notify(getErrorMessage(err, 'Could not load user accounts'), 'error');
    }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.updateUser(userId, { password });
      notify(`Password reset for ${name}`, 'success');
      setDialog(null);
    } catch (err) {
      notify(getErrorMessage(err, 'Could not reset the password'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`flex justify-end gap-2 group-focus-within:opacity-100 group-hover:opacity-100 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
    >
      <button type="button" aria-label={`View ${name}`} title="View employee" onClick={view} className={round}>
        {icon(EYE)}
      </button>
      <div className="group/btn relative">
        <button type="button" aria-label={`Manage access for ${name}`} onClick={() => setDialog('level')} className={round}>
          {icon(LOCK_EDIT)}
        </button>
        <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-black px-3 py-2 text-xs font-medium text-white group-hover/btn:block">
          Manage Access
        </span>
      </div>
      <div
        className="relative"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMenuOpen(false);
        }}
      >
        <button
          type="button"
          aria-label={`More actions for ${name}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.currentTarget.focus();
            setMenuOpen((o) => !o);
          }}
          className={`${round} ${menuOpen ? 'border-2 border-green-800' : ''}`}
        >
          •••
        </button>
        {menuOpen && (
          <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-60 rounded-lg border border-gray-200 bg-white py-2 shadow-xl">
            <button type="button" role="menuitem" onClick={openPassword} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-900 hover:bg-gray-50">
              {icon(KEY)} Reset User&apos;s Password
            </button>
            <button type="button" role="menuitem" disabled title="Passkeys are not set up in this system yet" className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-400">
              {icon(PERSON_KEY)} Remove All Passkeys
            </button>
          </div>
        )}
      </div>

      {dialog === 'level' && (
        <ManageAccessModal
          name={name}
          jobTitle={jobTitle}
          current={current}
          levels={levels}
          noAccessCount={noAccessCount}
          onClose={() => setDialog(null)}
          onUpdate={(levelId) => {
            setDialog(null);
            onUpdateAccess(levelId);
          }}
        />
      )}

      {dialog === 'password' && (
        <Dialog title="Reset User's Password" onClose={() => setDialog(null)}>
          <form onSubmit={savePassword}>
            <label htmlFor="new-password" className="mb-2 block text-sm text-gray-900">
              New password for {name}
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-400 px-3 py-2 text-sm"
            />
            <p className="mt-2 text-xs text-gray-500">At least 8 characters. This signs them out everywhere.</p>
            <div className="mt-5 flex justify-end">
              <button type="submit" disabled={busy} className="rounded-full bg-green-800 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                Reset Password
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
