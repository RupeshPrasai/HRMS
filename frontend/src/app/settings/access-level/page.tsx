'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { ToastContainer, useToast } from '@/components/Toast';
import AddEmployeesModal, { EmployeeRow, fullName } from '@/components/AddEmployeesModal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import MemberActions from '@/components/MemberActions';
import {
  AccessLevelRecord,
  LEVEL_TYPES,
  LevelType,
  levelGroupTitle,
  addLevel,
  loadLevels,
  removeLevel,
  setMembers,
} from '@/lib/accessLevels';

const OPTION_TEXT: Record<LevelType, string> = {
  employee: 'For Employees who should never see sensitive information for anyone but themselves.',
  manager: 'For Employees who can only see information for indirect and/or direct reports.',
  custom: 'For Employees who can see and/or edit information for some or all employees.',
};

const isLevelType = (value: string | null): value is LevelType => LEVEL_TYPES.some((t) => t.type === value);

/** "May 4 at 4:11 AM"; the year is added when it is not the current one. */
const formatLogin = (iso: string) => {
  const d = new Date(iso);
  const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  const day = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year });
  return `${day} at ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
};

export default function AccessLevelPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const embedded = searchParams.get('embedded') === 'true';
  const qs = embedded ? '?embedded=true' : '';

  const initialLevel = searchParams.get('level');
  const initialGroup = searchParams.get('group');
  // Filter: 'all', 'group:<type>' or 'level:<id>'.
  const [filter, setFilter] = useState<string>(
    initialLevel ? `level:${initialLevel}` : isLevelType(initialGroup) ? `group:${initialGroup}` : 'all',
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [levels, setLevels] = useState<AccessLevelRecord[]>([]);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  // Last login per employee record id, taken from the linked user account.
  const [lastLogins, setLastLogins] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // The level waiting for its delete to be confirmed.
  const [deleting, setDeleting] = useState<AccessLevelRecord | null>(null);
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => {
    setLevels(loadLevels());
    apiClient
      .getUsers()
      .then((r) => {
        const map: Record<string, string> = {};
        (r.data as { employee_id?: string | null; last_login?: string | null }[]).forEach((u) => {
          if (u.employee_id && u.last_login) map[u.employee_id] = u.last_login;
        });
        setLastLogins(map);
      })
      .catch(() => setLastLogins({}));
    apiClient
      .getEmployees()
      .then((r) => setEmployees(r.data as EmployeeRow[]))
      .catch(() => setEmployees([]));
  }, []);

  const reloadLevels = () => setLevels(loadLevels());

  const selectedLevel = filter.startsWith('level:') ? levels.find((l) => `level:${l.id}` === filter) : undefined;

  const heading = useMemo(() => {
    if (filter === 'all') return `All (${levels.length})`;
    if (filter.startsWith('group:')) {
      const type = filter.slice('group:'.length) as LevelType;
      return `${levelGroupTitle(type)} (${levels.filter((l) => l.type === type).length})`;
    }
    return selectedLevel?.name ?? '';
  }, [filter, levels, selectedLevel]);

  // One row per employee in the levels being viewed, with the level they are in.
  const rows = useMemo(() => {
    const shown =
      filter === 'all'
        ? levels
        : filter.startsWith('group:')
          ? levels.filter((l) => `group:${l.type}` === filter)
          : levels.filter((l) => `level:${l.id}` === filter);
    const q = search.trim().toLowerCase();
    return employees
      .filter((e) => !q || fullName(e).toLowerCase().includes(q) || (e.employee_id ?? '').toLowerCase().includes(q))
      .flatMap((e) => {
        const level = shown.find((l) => l.member_ids.includes(e.id));
        return level ? [{ e, level }] : [];
      })
      .sort((a, b) => fullName(a.e).localeCompare(fullName(b.e)));
  }, [employees, levels, filter, search]);

  const choose = (type: LevelType) => {
    setMenuOpen(false);
    router.push(`/settings/access-level/new/${type}${qs}`);
  };

  const remove = (id: string) => {
    removeLevel(id);
    reloadLevels();
    if (filter === `level:${id}`) setFilter('all');
  };

  // A copy has the same permissions and no employees.
  const duplicate = (level: AccessLevelRecord) => {
    const copy = addLevel({ type: level.type, name: `Copy of ${level.name}`, description: level.description, access: { ...level.access } });
    reloadLevels();
    setFilter(`level:${copy.id}`);
    addToast(`${copy.name} created`, 'success');
  };

  const addMembers = (ids: string[]) => {
    if (!selectedLevel) return;
    // An employee has one access level: adding here takes them out of their old one.
    levels.forEach((l) => {
      if (l.id !== selectedLevel.id && l.member_ids.some((id) => ids.includes(id))) {
        setMembers(l.id, l.member_ids.filter((id) => !ids.includes(id)));
      }
    });
    setMembers(selectedLevel.id, [...selectedLevel.member_ids, ...ids]);
    reloadLevels();
    const person = employees.find((e) => e.id === ids[0]);
    const who = ids.length > 1 ? `${ids.length} employees` : person ? fullName(person) : 'Employee';
    addToast(`${who} added to ${selectedLevel.name}`, 'success');
    setPickerOpen(false);
  };

  // Switching access leaves the employee in the chosen level only; null removes them from every level.
  const updateAccess = (employeeId: string, levelId: string | null) => {
    levels.forEach((l) => {
      const without = l.member_ids.filter((id) => id !== employeeId);
      const next = l.id === levelId ? [...without, employeeId] : without;
      if (next.length !== l.member_ids.length || l.id === levelId) setMembers(l.id, next);
    });
    reloadLevels();
    const target = levels.find((l) => l.id === levelId);
    addToast(target ? `Access changed to ${target.name}` : 'Access removed', 'success');
  };

  const available = selectedLevel ? employees.filter((e) => !selectedLevel.member_ids.includes(e.id)) : [];
  const levelOf = (employeeId: string) =>
    levels
      .filter((l) => l.member_ids.includes(employeeId))
      .map((l) => l.name)
      .join(', ');

  const sidebarItem = (key: string, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => {
        setFilter(key);
        setSearch('');
      }}
      className={`block w-full rounded-lg px-4 py-2 text-left text-sm ${key.startsWith('group:') ? 'font-semibold' : ''} ${
        filter === key ? 'bg-gray-100 font-semibold text-gray-900' : 'text-gray-700 hover:bg-gray-50'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex gap-8">
      {/* Levels sidebar */}
      <aside className="w-64 shrink-0 space-y-1">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold header-text">Levels</h2>
          <div
            className="relative"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMenuOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setMenuOpen(false);
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.focus();
                setMenuOpen((open) => !open);
              }}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Add access level"
              className="flex items-center gap-1 rounded-full border border-gray-300 bg-white px-2 py-1 text-gray-700 shadow-sm hover:bg-gray-50"
            >
              <span className="text-lg leading-none">+</span>
              <span className="text-xs">▾</span>
            </button>

            {menuOpen && (
              <div role="menu" className="absolute left-0 z-20 mt-2 w-96 rounded-lg border border-gray-200 bg-white py-2 shadow-xl">
                {LEVEL_TYPES.map((t) => (
                  <button
                    key={t.type}
                    type="button"
                    role="menuitem"
                    onClick={() => choose(t.type)}
                    className="block w-full px-4 py-3 text-left hover:bg-gray-50"
                  >
                    <span className="block font-semibold text-gray-900">{t.title}</span>
                    <span className="mt-1 block text-sm text-gray-500">{OPTION_TEXT[t.type]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {sidebarItem('all', `All (${levels.length})`)}

        {LEVEL_TYPES.map((t) => {
          const ofType = levels.filter((l) => l.type === t.type);
          return (
            <div key={t.type} className="pt-4">
              {sidebarItem(`group:${t.type}`, `${t.groupTitle} (${ofType.length})`)}
              {ofType.map((l) => (
                <div key={l.id} className="pl-4">
                  {sidebarItem(`level:${l.id}`, `${l.name} (${l.member_ids.length})`)}
                </div>
              ))}
            </div>
          );
        })}
      </aside>

      {/* Main panel */}
      <section className="min-w-0 flex-1 space-y-4">
        <div>
          <h2 className="text-2xl font-bold header-text">{heading}</h2>
          <p className="mt-1 text-gray-600">
            {selectedLevel ? selectedLevel.description : 'Give your Employees Access Levels to determine their access to information in the system.'}
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 border-b border-gray-200 pb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            aria-label="Search employees"
            className="w-96 rounded-full border border-gray-400 bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
          />
          {selectedLevel && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="flex items-center gap-2 rounded-full border border-indigo-600 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-indigo-50"
              >
                <span className="text-lg leading-none">⊕</span> Add Employees
              </button>
              <div
                className="relative"
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSettingsOpen(false);
                }}
              >
                <button
                  type="button"
                  aria-label="Access level settings"
                  aria-haspopup="menu"
                  aria-expanded={settingsOpen}
                  onClick={(e) => {
                    e.currentTarget.focus();
                    setSettingsOpen((open) => !open);
                  }}
                  className="flex items-center gap-1 rounded-full border border-gray-400 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
                >
                  ⚙ <span className="text-xs">▾</span>
                </button>
                {settingsOpen && (
                  <div role="menu" className="absolute right-0 z-30 mt-2 w-60 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white py-2 shadow-xl">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => router.push(`/settings/access-level/edit?id=${selectedLevel.id}${embedded ? '&embedded=true' : ''}`)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-gray-900 hover:bg-gray-50"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden>
                        <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-4-2 1-2-1V4H9v3L7 8 5 7l-2 4 2 1v0l-2 1 2 4 2-1 2 1v4h6v-4l2-1 2 1 2-4-2-1z" />
                      </svg>
                      Access Level Settings
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSettingsOpen(false);
                        duplicate(selectedLevel);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-gray-900 hover:bg-gray-50"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden>
                        <path d="M9 9h11v11H9zM5 15H4V4h11v1" />
                      </svg>
                      Duplicate Access Level
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSettingsOpen(false);
                        setDeleting(selectedLevel);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-gray-900 hover:bg-gray-50"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden>
                        <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                      </svg>
                      Delete Access Level
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="mb-4 text-6xl text-gray-300" aria-hidden>
              ❦
            </div>
            <p className="font-serif text-xl font-semibold text-gray-600">
              {search.trim()
                ? 'No employees match your search.'
                : selectedLevel
                  ? "There aren't any employees with this Access Level yet."
                  : "There aren't any employees in these Access Levels yet."}
            </p>
            {selectedLevel && !search.trim() && (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="mt-6 flex items-center gap-2 rounded-full border border-gray-400 bg-white px-5 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                <span className="text-lg leading-none">⊕</span> Add Employees
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-lg bg-white shadow-sm">
            <table className="w-full">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Last Login</th>
                  <th className="px-6 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {rows.map(({ e, level }) => (
                  <tr key={e.id} className="group hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <a href={`/hr/people/employees/${e.id}`} target="_top" className="font-medium header-text hover:underline">
                        {fullName(e)}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{lastLogins[e.id] ? formatLogin(lastLogins[e.id]) : ''}</td>
                    <td className="px-6 py-2">
                      <MemberActions
                        employeeId={e.id}
                        name={fullName(e)}
                        jobTitle={e.job_title}
                        current={level}
                        levels={levels}
                        noAccessCount={employees.filter((p) => !levels.some((l) => l.member_ids.includes(p.id))).length}
                        onUpdateAccess={(levelId) => updateAccess(e.id, levelId)}
                        notify={addToast}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pickerOpen && selectedLevel && (
          <AddEmployeesModal
            levelName={selectedLevel.name}
            candidates={available}
            levelOf={levelOf}
            onClose={() => setPickerOpen(false)}
            onAdd={addMembers}
          />
        )}
      </section>

      <ConfirmDialog
        isOpen={!!deleting}
        options={{ title: 'Delete Access Level', message: `Are you sure you want to delete the access level "${deleting?.name}"?`, confirmText: 'Delete', isDangerous: true }}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove(deleting.id);
          setDeleting(null);
        }}
      />

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
