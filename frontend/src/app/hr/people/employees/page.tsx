'use client';

import { PageLoader } from '@/components/PageLoader';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, subtreeOf, useSelectedCompanyId } from '@/lib/companyScope';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ToastContainer, takeFlashToast, useToast } from '@/components/Toast';
import { canEditEmployees, useAuthStore } from '@/stores/authStore';
import ActionButtons from '@/components/ActionButtons';
import { useRouter } from 'next/navigation';
import DraftsPanel, { Draft } from './drafts-panel';
import OrgChart from './org-chart';
import Directory from './directory';
import { useDirectorySettings } from '@/lib/directory';
import DefaultAvatar from '@/components/DefaultAvatar';

interface Employee {
  id: string;
  company_id: string;
  employee_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  job_title: string;
  work_location: string | null;
  joined_date: string;
  employment_status: string;
  profile_photo_url: string | null;
  email: string;
  mobile: string | null;
  office_phone: string | null;
  details: string | null;
  department: { name: string; division?: { name: string } | null } | null;
  reporting_manager: { id: string; first_name: string; last_name: string; job_title: string } | null;
  department_id: string;
  employment_type: string;
  office_email: string | null;
  personal_email: string | null;
}

interface WorkLocation {
  name: string;
  company_id: string;
  city: string | null;
  country: string | null;
  time_zone: string | null;
}

interface Organization {
  id: string;
  companies?: { id: string; name: string; parent_company_id?: string | null }[];
}

type Status = 'ACTIVE' | 'ONBOARDING' | 'ON_LEAVE' | 'DISMISSED' | 'INACTIVE';
const STATUS_LABEL: Record<Status, string> = { ACTIVE: 'Active', ONBOARDING: 'Onboarding', ON_LEAVE: 'On leave', DISMISSED: 'Dismissed', INACTIVE: 'Inactive' };
const STATUS_CLASS: Record<Status, string> = {
  ACTIVE: 'bg-teal-50 text-teal-800',
  ONBOARDING: 'bg-indigo-100 text-indigo-800',
  ON_LEAVE: 'bg-purple-100 text-purple-800',
  DISMISSED: 'bg-orange-100 text-orange-800',
  INACTIVE: 'bg-gray-200 text-gray-700',
};
const AVATAR_CLASS = ['bg-orange-100 text-orange-800', 'bg-indigo-100 text-indigo-800', 'bg-teal-100 text-teal-800', 'bg-purple-100 text-purple-800'];

// A joining date after today means Onboarding. Calendar dates are compared, so the time zone does not matter.
function statusOf(e: Employee): Status {
  if (e.employment_status === 'RESIGNED' || e.employment_status === 'TERMINATED') return 'DISMISSED';
  if (e.employment_status === 'INACTIVE') return 'INACTIVE';
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if ((e.joined_date || '').slice(0, 10) > today) return 'ONBOARDING';
  return e.employment_status === 'ON_LEAVE' ? 'ON_LEAVE' : 'ACTIVE';
}

const emailOf = (e: Employee) => e.office_email || e.email;
const startDate = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-';

// Values typed on the employee form that have no column of their own.
function extras(e: Employee): { work_extension?: string; linkedin_url?: string; twitter_feed?: string; social_links_facebook_url?: string } {
  try {
    return e.details ? JSON.parse(e.details) : {};
  } catch {
    return {};
  }
}

// Only web addresses become links; a bare profile name is put on the site's own address.
function profileLink(value: string | undefined, site: string) {
  const v = (value || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  return v.includes(site) ? `https://${v.replace(/^\/+/, '')}` : `https://${site}/${encodeURIComponent(v.replace(/^@/, ''))}`;
}

const VIEWS = [
  ['table', 'Table'],
  ['cards', 'Cards'],
  ['org', 'Org chart'],
  ['directory', 'Directory'],
] as const;
type View = (typeof VIEWS)[number][0];

const COLUMNS = [
  { key: 'name', label: 'Employee', value: (e: Employee) => fullName(e) },
  { key: 'title', label: 'Job title', value: (e: Employee) => e.job_title || '' },
  { key: 'department', label: 'Department', value: (e: Employee) => e.department?.name || '' },
  { key: 'location', label: 'Location', value: (e: Employee) => e.work_location || '' },
  { key: 'start', label: 'Start date', value: (e: Employee) => e.joined_date || '' },
  { key: 'status', label: 'Status', value: (e: Employee) => STATUS_LABEL[statusOf(e)] },
] as const;
type SortKey = (typeof COLUMNS)[number]['key'];

function exportCsv(rows: Employee[]) {
  // A leading quote stops spreadsheets from running a value as a formula.
  const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const lines = [
    ['Employee ID', 'Name', 'Email', 'Job title', 'Department', 'Location', 'Start date', 'Status', 'Manager'],
    ...rows.map((e) => [
      e.employee_id,
      fullName(e),
      emailOf(e),
      e.job_title || '',
      e.department?.name || '',
      e.work_location || '',
      (e.joined_date || '').slice(0, 10),
      STATUS_LABEL[statusOf(e)],
      e.reporting_manager ? `${e.reporting_manager.first_name} ${e.reporting_manager.last_name}` : '',
    ]),
  ];
  const url = URL.createObjectURL(new Blob(['\ufeff' + lines.map((l) => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'people.csv';
  a.click();
  URL.revokeObjectURL(url);
}

const fullName = (e: Employee) => [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(' ');
const initials = (first: string, last: string) => `${first[0] || ''}${last[0] || ''}`.toUpperCase();
function Avatar({ e, size }: { e: Employee; size: string }) {
  return e.profile_photo_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img data-photo src={e.profile_photo_url} alt="" className={`${size} rounded-full object-cover`} />
  ) : (
    <DefaultAvatar className={`${size} rounded-full`}>
    <span data-photo className={`${size} shrink-0 rounded-full font-semibold flex items-center justify-center ${AVATAR_CLASS[(e.first_name.charCodeAt(0) + e.last_name.charCodeAt(0) || 0) % AVATAR_CLASS.length]}`}>
      {initials(e.first_name, e.last_name)}
    </span>
    </DefaultAvatar>
  );
}

export default function EmployeesPage() {
  const selected = useSelectedCompanyId();
  // The org chart and directory views follow Settings > Company Directory.
  const { settings: directory } = useDirectorySettings();
  const views = VIEWS.filter(([v]) => (v !== 'org' || directory?.canViewOrgChart) && (v !== 'directory' || directory?.canViewDirectory));
  const router = useRouter();
  // Admins and access levels with Edit on Employees. The server enforces the same rule.
  const user = useAuthStore((s) => s.user);
  const canAdd = !user?.menus || canEditEmployees(user);
  const myEmployeeId = useAuthStore((s) => s.user?.employee_id);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Status | 'ALL' | 'DRAFTS'>('ALL');
  const [chosenLayout, setLayout] = useState<View>('table');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [location, setLocation] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'name', asc: true });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [focusId, setFocusId] = useState(''); // person to point out in the org chart
  const [locationList, setLocationList] = useState<WorkLocation[]>([]);
  const [managerId, setManagerId] = useState<string | null>(null); // null = manager picker closed
  const [busy, setBusy] = useState('');
  const { toasts, addToast, removeToast } = useToast();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  useEffect(() => {
    apiClient.getEmployeeDrafts().then((r) => setDrafts(r.data)).catch(() => setDrafts([]));
    if (new URLSearchParams(window.location.search).get('tab') === 'drafts') setTab('DRAFTS');
  }, []);
  const removeDraft = async (id: string) => {
    if (!confirm('Delete this draft? This cannot be undone.')) return;
    try {
      await apiClient.deleteEmployeeDraft(id);
      setDrafts((old) => old.filter((d) => d.id !== id));
      addToast('Draft deleted', 'success');
    } catch (e) {
      addToast(getErrorMessage(e, 'Failed to delete the draft'), 'error');
    }
  };
  // City, time zone and region for the directory. Without access to locations it shows the location name only.
  useEffect(() => {
    Promise.all(orgs.map((o) => apiClient.getLocations(o.id).then((r) => r.data).catch(() => [])))
      .then((lists) => setLocationList(lists.flat()));
  }, [orgs]);
  // A save on the form redirects here; show its confirmation.
  useEffect(() => {
    const message = takeFlashToast();
    if (message) addToast(message, 'success');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reload = () => apiClient.getEmployees().then((r) => setEmployees(r.data));

  useEffect(() => {
    Promise.all([apiClient.getEmployees(), apiClient.getOrganizations()])
      .then(([e, o]) => {
        setEmployees(e.data);
        setOrgs(o.data);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load employees')))
      .finally(() => setLoading(false));
  }, []);

  // A company shows its own employees and those of its subsidiaries.
  const inScope = useMemo(() => {
    if (selected === ALL_COMPANIES) return employees;
    const ids = selected.startsWith(ORG_PREFIX)
      ? orgs.find((o) => ORG_PREFIX + o.id === selected)?.companies || []
      : subtreeOf(orgs.flatMap((o) => o.companies || []), selected);
    const set = new Set(ids.map((c) => c.id));
    return employees.filter((e) => set.has(e.company_id));
  }, [employees, orgs, selected]);

  const departments = Array.from(new Set(inScope.map((e) => e.department?.name || '').filter(Boolean))).sort();
  const locations = Array.from(new Set(inScope.map((e) => e.work_location || '').filter(Boolean))).sort();
  const count = (s: Status) => inScope.filter((e) => statusOf(e) === s).length;
  const tabs: [Status | 'ALL' | 'DRAFTS', string, number][] = [
    ['ALL', 'All', inScope.length],
    ['ACTIVE', 'Active', count('ACTIVE')],
    ['ONBOARDING', 'Onboarding', count('ONBOARDING')],
    ['ON_LEAVE', 'On leave', count('ON_LEAVE')],
    ['DISMISSED', 'Dismissed', count('DISMISSED')],
    ['INACTIVE', 'Inactive', count('INACTIVE')],
    ['DRAFTS', 'Drafts', drafts.length],
  ];
  const q = search.trim().toLowerCase();
  // A view the settings do not allow falls back to the table.
  const layout: View = views.some(([v]) => v === chosenLayout) ? chosenLayout : 'table';
  const column = COLUMNS.find((c) => c.key === sort.key)!;
  const shown = inScope
    .filter(
      (e) =>
        (tab === 'ALL' || statusOf(e) === tab) &&
        (!department || e.department?.name === department) &&
        (!location || e.work_location === location) &&
        (!q || `${fullName(e)} ${e.employee_id} ${e.job_title} ${emailOf(e)}`.toLowerCase().includes(q))
    )
    .sort((a, b) => column.value(a).localeCompare(column.value(b)) * (sort.asc ? 1 : -1));

  // Bulk actions apply only to people who are on screen, never to rows hidden by a filter.
  const chosen = shown.filter((e) => picked.has(e.id));
  const allChosen = shown.length > 0 && chosen.length === shown.length;
  const togglePick = (id: string) =>
    setPicked((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const deselect = () => {
    setPicked(new Set());
    setManagerId(null);
  };

  const bulkUpdate = async (rows: Employee[], data: Record<string, string>, done: string) => {
    setBusy('bulk');
    setError('');
    const results = await Promise.allSettled(rows.map((e) => apiClient.updateEmployee(e.id, data)));
    const failed = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    if (failed.length) setError(`${failed.length} of ${rows.length} failed: ${getErrorMessage(failed[0].reason, 'Update failed')}`);
    else {
      addToast(done, 'success');
      deselect();
    }
    await reload().catch((err) => setError(getErrorMessage(err, 'Failed to load employees')));
    setBusy('');
  };

  const notDismissed = chosen.filter((e) => statusOf(e) !== 'DISMISSED');
  const dismissed = chosen.filter((e) => statusOf(e) === 'DISMISSED');
  const dismiss = () => {
    if (!confirm(`Dismiss ${notDismissed.length} of the selected people? They will not be able to sign in.`)) return;
    bulkUpdate(notDismissed, { employment_status: 'TERMINATED' }, 'Dismissed');
  };

  const setStatus = (status: 'ACTIVE' | 'INACTIVE') => {
    const rows = chosen.filter((e) => e.employment_status === (status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'));
    if (status === 'INACTIVE' && !confirm(`Deactivate ${rows.length} of the selected people? They will not be able to sign in.`)) return;
    bulkUpdate(rows, { employment_status: status }, status === 'ACTIVE' ? 'Activated' : 'Deactivated');
  };

  const button = 'px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50';
  const field = 'px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm';

  const deleteEmployee = async (e: Employee) => {
    if (!confirm(`Delete ${fullName(e)} permanently? Their documents and history are removed and they can no longer sign in. This cannot be undone.`)) return;
    setBusy(e.id);
    setError('');
    try {
      await apiClient.deleteEmployee(e.id);
      setPicked((old) => new Set(Array.from(old).filter((id) => id !== e.id)));
      addToast('Employee deleted', 'success');
      await reload();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete the employee'));
    }
    setBusy('');
  };

  const openView = (id: string) => router.push(`/hr/people/employees/${id}`);
  // Double-click on a person opens their record, except on a checkbox, button or link.
  const openOnDoubleClick = (id: string) => (event: React.MouseEvent) => {
    if (!(event.target as HTMLElement).closest('input, button, a')) openView(id);
  };
  // "View in org chart" on a person's record comes back here.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('org');
    if (id) viewInChart(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The same view, edit and delete icons as the other lists. Everyone may view.
  const rowActions = (e: Employee) => (
    <ActionButtons
      onView={() => openView(e.id)}
      viewTitle={`View ${fullName(e)}`}
      viewLabel="View"
      showEdit={canEditEmployees(user, e.id)}
      onEdit={() => router.push(`/hr/people/employees/${e.id}?edit=1`)}
      onDelete={() => busy !== e.id && deleteEmployee(e)}
      showDelete={canEditEmployees(user, e.id) && e.id !== myEmployeeId}
      editTitle={`Edit ${fullName(e)}`}
      editLabel="Edit"
      deleteLabel="Delete"
      deleteTitle={`Delete ${fullName(e)}`}
    />
  );

  // Only the table and cards can select people, so leaving them clears the selection.
  const showView = (view: View) => {
    setLayout(view);
    setFocusId('');
    if (view === 'org' || view === 'directory') deselect();
  };
  const viewInChart = (id: string) => {
    setTab('ALL');
    setSearch('');
    setDepartment('');
    setLocation('');
    showView('org');
    setFocusId(id);
  };

  const directoryPeople = () =>
    shown.map((e) => {
      const place =
        locationList.find((l) => l.name === e.work_location && l.company_id === e.company_id) ||
        locationList.find((l) => l.name === e.work_location);
      const extra = extras(e);
      const status = statusOf(e);
      return {
        id: e.id,
        firstName: e.first_name,
        lastName: e.last_name,
        name: fullName(e),
        title: e.job_title,
        department: e.department?.name || '',
        photo: e.profile_photo_url,
        place: [place?.city, place?.country].filter(Boolean).join(', ') || e.work_location || '',
        timeZone: place?.time_zone || null,
        division: e.department?.division?.name || '',
        facebook: profileLink(extra.social_links_facebook_url, 'facebook.com'),
        email: emailOf(e),
        workPhone: e.office_phone || '',
        extension: extra.work_extension || '',
        mobile: e.mobile || '',
        linkedin: profileLink(extra.linkedin_url, 'linkedin.com'),
        twitter: profileLink(extra.twitter_feed, 'twitter.com'),
        manager: e.reporting_manager ? `${e.reporting_manager.first_name} ${e.reporting_manager.last_name}` : '',
        directReports: employees.filter((r) => r.reporting_manager?.id === e.id && statusOf(r) !== 'DISMISSED').length,
        status: status === 'ACTIVE' ? '' : STATUS_LABEL[status],
      };
    });

  return (
    <div className="p-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">People</h1>
          <p className="text-sm text-gray-500">
            {shown.length} of {inScope.length} people.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className={button} disabled={shown.length === 0} onClick={() => exportCsv(chosen.length ? chosen : shown)}>
            Export
          </button>
          {canAdd && (
            <Link href="/hr/people/employees/new" className="px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg border border-indigo-600 hover:bg-indigo-700">
              Add employee
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1 mt-4 border-b border-gray-200">
        {tabs
          // Inactive and Drafts only appear when there is something in them.
          .filter(([key, , n]) => (key !== 'INACTIVE' && key !== 'DRAFTS') || n > 0 || tab === key)
          .map(([key, label, n]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                deselect();
              }}
              className={`px-4 py-3 text-sm font-semibold border-b-2 ${tab === key ? 'border-indigo-700 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
            >
              {label} <span className="font-normal">{n}</span>
            </button>
          ))}
      </div>

      {error && <div className="p-3 mt-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

      {tab === 'DRAFTS' ? (
        <div className="mt-4 p-5 bg-white rounded-xl border border-gray-200">
          <DraftsPanel drafts={drafts} onDelete={removeDraft} />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, title or email" className={`${field} w-72`} />
            <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department" className={field}>
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Location" className={field}>
              <option value="">All locations</option>
              {locations.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
            <div className="ml-auto flex rounded-lg border border-gray-300 bg-white overflow-hidden">
              {views.map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => showView(v)}
                  aria-pressed={layout === v}
                  className={`px-5 py-2.5 text-sm font-semibold ${layout === v ? 'bg-indigo-100 text-indigo-800' : 'text-gray-900 hover:bg-gray-50'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {chosen.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 mt-4 px-4 py-2.5 rounded-xl bg-indigo-100">
              <p className="text-sm font-bold text-gray-900">
                {chosen.length} {chosen.length === 1 ? 'person' : 'people'} selected
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {managerId === null ? (
                  <>
                    <a href={`mailto:${chosen.map((e) => encodeURIComponent(emailOf(e))).join(',')}`} className={button}>
                      Send message
                    </a>
                    {canEditEmployees(user) && (
                      <>
                    <button type="button" className={button} disabled={busy === 'bulk'} onClick={() => setManagerId('')}>
                      Change manager
                    </button>
                    {chosen.some((e) => e.employment_status === 'ACTIVE') && (
                      <button type="button" className={button} disabled={busy === 'bulk'} onClick={() => setStatus('INACTIVE')}>
                        Deactivate
                      </button>
                    )}
                    {chosen.some((e) => e.employment_status === 'INACTIVE') && (
                      <button type="button" className={button} disabled={busy === 'bulk'} onClick={() => setStatus('ACTIVE')}>
                        Activate
                      </button>
                    )}
                    {notDismissed.length > 0 && (
                      <button type="button" className={`${button} !text-red-700`} disabled={busy === 'bulk'} onClick={dismiss}>
                        Dismiss
                      </button>
                    )}
                    {dismissed.length > 0 && (
                      <button type="button" className={button} disabled={busy === 'bulk'} onClick={() => bulkUpdate(dismissed, { employment_status: 'ACTIVE' }, 'Reinstated')}>
                        Reinstate
                      </button>
                    )}
                      </>
                    )}
                    <button type="button" className={button} onClick={deselect}>
                      Deselect
                    </button>
                  </>
                ) : (
                  <>
                    <select value={managerId} onChange={(e) => setManagerId(e.target.value)} aria-label="New manager" className={field}>
                      <option value="">Choose a manager</option>
                      {inScope
                        .filter((e) => !picked.has(e.id) && ['ACTIVE', 'ON_LEAVE'].includes(statusOf(e)))
                        .sort((a, b) => fullName(a).localeCompare(fullName(b)))
                        .map((e) => (
                          <option key={e.id} value={e.id}>{fullName(e)}</option>
                        ))}
                    </select>
                    <button type="button" className={button} disabled={!managerId || busy === 'bulk'} onClick={() => bulkUpdate(chosen, { reporting_to_id: managerId }, 'Manager changed')}>
                      Save
                    </button>
                    <button type="button" className={button} onClick={() => setManagerId(null)}>
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="mt-4">
            {loading ? (
              <PageLoader />
            ) : shown.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-10 bg-white rounded-xl border border-gray-200">No employees to show.</p>
            ) : layout === 'org' ? (
              <div className="overflow-x-auto">
                <OrgChart
                  onOpen={openView}
                  focusId={focusId}
                  people={shown.map((e) => ({
                    id: e.id,
                    name: statusOf(e) === 'DISMISSED' ? `${fullName(e)} (dismissed)` : fullName(e),
                    title: e.job_title,
                    department: e.department?.name || '',
                    managerId: e.reporting_manager?.id || null,
                  }))}
                />
              </div>
            ) : layout === 'directory' ? (
              <Directory
                people={directoryPeople()}
                fields={directory!.fields}
                onViewInChart={directory!.canViewOrgChart ? viewInChart : undefined}
                actions={(id) => rowActions(shown.find((e) => e.id === id)!)}
                onOpen={openView}
              />
            ) : layout === 'cards' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {shown.map((e) => (
                  <div key={e.id} onDoubleClick={openOnDoubleClick(e.id)} className={`rounded-xl border bg-white p-5 ${picked.has(e.id) ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-gray-200'}`}>
                    <div className="flex items-start justify-between">
                      <Avatar e={e} size="w-12 h-12 text-sm" />
                      <input type="checkbox" aria-label={`Select ${fullName(e)}`} checked={picked.has(e.id)} onChange={() => togglePick(e.id)} className="w-6 h-6 accent-indigo-600" />
                    </div>
                    <p className="mt-3 font-semibold text-indigo-700 truncate">{fullName(e)}</p>
                    <p className="text-sm text-gray-900 truncate">{e.job_title || '-'}</p>
                    <p className="text-xs text-gray-500 truncate">{[e.department?.name, e.work_location].filter(Boolean).join(', ') || '-'}</p>
                    <span className={`inline-block mt-3 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_CLASS[statusOf(e)]}`}>{STATUS_LABEL[statusOf(e)]}</span>
                    <div className="mt-3 pt-3 border-t border-gray-100">{rowActions(e)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-left text-xs text-gray-500 border-b border-gray-200">
                    <tr>
                      <th className="w-16 px-5 py-4">
                        <input
                          type="checkbox"
                          aria-label="Select all"
                          checked={allChosen}
                          ref={(el) => {
                            if (el) el.indeterminate = chosen.length > 0 && !allChosen;
                          }}
                          onChange={() => setPicked(allChosen ? new Set() : new Set(shown.map((e) => e.id)))}
                          className="w-5 h-5 align-middle accent-indigo-600"
                        />
                      </th>
                      {COLUMNS.map((c) => (
                        <th key={c.key} className="px-3 py-4" aria-sort={sort.key === c.key ? (sort.asc ? 'ascending' : 'descending') : 'none'}>
                          <button type="button" className="font-semibold hover:text-gray-900" onClick={() => setSort({ key: c.key, asc: sort.key === c.key ? !sort.asc : true })}>
                            {c.label}
                            {sort.key === c.key && (sort.asc ? ' ↑' : ' ↓')}
                          </button>
                        </th>
                      ))}
                      <th className="px-3 py-4 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((e) => (
                      <tr key={e.id} onDoubleClick={openOnDoubleClick(e.id)} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                        <td className="px-5 py-3">
                          <input type="checkbox" aria-label={`Select ${fullName(e)}`} checked={picked.has(e.id)} onChange={() => togglePick(e.id)} className="w-5 h-5 align-middle accent-indigo-600" />
                        </td>
                        <td className="px-3 py-3">
                          <span className="flex items-center gap-3">
                            <Avatar e={e} size="w-10 h-10 text-xs" />
                            <span>
                              <span className="block font-semibold text-indigo-700">{fullName(e)}</span>
                              <span className="block text-xs text-gray-500">{emailOf(e)}</span>
                            </span>
                          </span>
                        </td>
                        <td className="px-3 py-3">{e.job_title || '-'}</td>
                        <td className="px-3 py-3">{e.department?.name || '-'}</td>
                        <td className="px-3 py-3">{e.work_location || '-'}</td>
                        <td className="px-3 py-3 whitespace-nowrap">{startDate(e.joined_date)}</td>
                        <td className="px-3 py-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${STATUS_CLASS[statusOf(e)]}`}>{STATUS_LABEL[statusOf(e)]}</span>
                        </td>
                        <td className="px-3 py-3">{rowActions(e)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
