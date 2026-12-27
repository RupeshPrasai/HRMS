'use client';

import { PageLoader } from '@/components/PageLoader';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, subtreeOf, useSelectedCompanyId } from '@/lib/companyScope';
import { LoadingSpinner } from '@/components/LoadingSpinner';

interface Employee {
  id: string;
  company_id: string;
  employee_id: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  job_title: string;
  work_location: string | null;
  date_of_birth: string | null;
  mobile: string | null;
  phone: string | null;
  joined_date: string;
  employment_status: string;
  profile_photo_url: string | null;
  details: string | null;
  department: { name: string } | null;
  reporting_manager: { first_name: string; last_name: string; job_title: string } | null;
  department_id: string;
  employment_type: string;
  office_email: string | null;
  personal_email: string | null;
}

interface Organization {
  id: string;
  companies?: { id: string; name: string; parent_company_id?: string | null }[];
}

const STATUS_LABEL: Record<string, string> = { ACTIVE: 'Active', ON_LEAVE: 'On leave', INACTIVE: 'Inactive', RESIGNED: 'Resigned', TERMINATED: 'Terminated' };
const STATUS_CLASS: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700',
  ON_LEAVE: 'bg-amber-100 text-amber-700',
  INACTIVE: 'bg-gray-200 text-gray-700',
  RESIGNED: 'bg-red-100 text-red-700',
  TERMINATED: 'bg-red-100 text-red-700',
};

const fullName = (e: Employee) => [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(' ');
const initials = (first: string, last: string) => `${first[0] || ''}${last[0] || ''}`.toUpperCase();
const birthday = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : 'N/A';

function extras(e: Employee): { job_grade?: string; work_extension?: string } {
  try {
    return e.details ? JSON.parse(e.details) : {};
  } catch {
    return {};
  }
}

function Avatar({ e, size }: { e: Employee; size: string }) {
  return e.profile_photo_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={e.profile_photo_url} alt="" className={`${size} rounded-full object-cover`} />
  ) : (
    <span className={`${size} rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center`}>
      {initials(e.first_name, e.last_name)}
    </span>
  );
}

export default function EmployeesPage() {
  const selected = useSelectedCompanyId();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'current' | 'upcoming'>('current');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState('');

  const reload = () => apiClient.getEmployees().then((r) => setEmployees(r.data));

  // Active <-> Inactive. Inactive also blocks the employee's login.
  const toggleStatus = (e: Employee) => {
    const next = e.employment_status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setBusy(e.id);
    setError('');
    apiClient
      .updateEmployee(e.id, { employment_status: next })
      .then(reload)
      .catch((err) => setError(getErrorMessage(err, 'Failed to change status')))
      .finally(() => setBusy(''));
  };

  const statusButton = (e: Employee) => (
    <button
      type="button"
      onClick={() => toggleStatus(e)}
      disabled={busy === e.id}
      title="Click to switch between Active and Inactive"
      className={`px-3 py-1 rounded-full text-xs font-semibold disabled:opacity-50 ${STATUS_CLASS[e.employment_status] || 'bg-gray-100 text-gray-600'}`}
    >
      {STATUS_LABEL[e.employment_status] || e.employment_status}
    </button>
  );
  const editButton = (e: Employee) => (
    <Link href={`/hr/people/employees/${e.id}/edit`} className="px-3 py-1 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50">
      Edit
    </Link>
  );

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

  const active = inScope.filter((e) => !['RESIGNED', 'TERMINATED'].includes(e.employment_status));
  // Compare calendar dates (YYYY-MM-DD) so a hire date of today is Current, whatever the time zone.
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hiredBy = (e: Employee) => (e.joined_date || '').slice(0, 10) <= today;
  const current = active.filter(hiredBy);
  const upcoming = active.filter((e) => !hiredBy(e));
  const q = search.trim().toLowerCase();
  const shown = (tab === 'current' ? current : upcoming).filter(
    (e) => !q || `${fullName(e)} ${e.employee_id} ${e.job_title} ${e.department?.name || ''}`.toLowerCase().includes(q)
  );

  const info = (label: string, value: string) => (
    <div>
      <p className="text-[11px] text-gray-400">{label}</p>
      <p className="text-xs text-gray-800 truncate">{value}</p>
    </div>
  );

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-200">
          <div>
            <h1 className="text-lg font-bold text-gray-900">Employee List</h1>
            <p className="text-xs text-gray-500">Employees associated with the selected company and its subsidiaries.</p>
          </div>
          <div className="flex items-center gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employees"
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-56"
            />
            <Link href="/hr/people/employees/new" className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700">
              + Add Employee
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 border-b border-gray-200">
          <div className="flex gap-6">
            {([['current', 'Current Employees', current.length], ['upcoming', 'Upcoming Employees', upcoming.length]] as const).map(([key, label, count]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`py-3 text-sm border-b-2 ${tab === key ? 'border-indigo-600 text-indigo-700 font-semibold' : 'border-transparent text-gray-500'}`}
              >
                {label} <span className="ml-1 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs">{count}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            {(['grid', 'list'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setLayout(v)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${layout === v ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5">
          {error && <div className="p-3 mb-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}
          {loading ? (
            <PageLoader />
          ) : shown.length === 0 ? (
            <p className="text-center text-gray-500 text-sm py-10">No employees to show.</p>
          ) : layout === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {shown.map((e) => (
                <div key={e.id} className="rounded-lg border border-gray-200 shadow-sm overflow-hidden bg-white">
                  <div className="h-16 header-banner" />
                  <div className="px-4 pb-3 text-center">
                    <div className="-mt-8 flex justify-center">
                      <div className="p-1 bg-white rounded-full">
                        <Avatar e={e} size="w-14 h-14" />
                      </div>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-indigo-700 truncate">{fullName(e)}</p>
                    <p className="text-[11px] text-gray-500 truncate">
                      {e.job_title} | {e.department?.name}
                    </p>
                    <p className="text-[11px] text-gray-400">{extras(e).job_grade || e.employee_id}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 px-4 py-3 border-t border-gray-100">
                    {info('Branch', e.work_location || 'N/A')}
                    {info('Date of Birth', birthday(e.date_of_birth))}
                    {info('Phone No', e.mobile || e.phone || '-')}
                    {info('Ext No', extras(e).work_extension || 'N/A')}
                  </div>
                  <p className="text-center text-xs font-semibold text-gray-400 border-t border-gray-100 py-1.5">Supervisor</p>
                  <div className="flex items-center gap-2 px-4 py-2 border-t border-gray-100 min-h-[48px]">
                    {e.reporting_manager ? (
                      <>
                        <span className="w-7 h-7 rounded-full bg-gray-200 text-gray-600 text-[10px] font-bold flex items-center justify-center">
                          {initials(e.reporting_manager.first_name, e.reporting_manager.last_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs text-indigo-700 truncate">
                            {e.reporting_manager.first_name} {e.reporting_manager.last_name}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">{e.reporting_manager.job_title}</p>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-gray-400">Not assigned</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-gray-100">
                    {statusButton(e)}
                    {editButton(e)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-gray-500 border-b border-gray-200">
                <tr>
                  {['Employee', 'ID', 'Job Title', 'Department', 'Phone', 'Supervisor', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="py-2 pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((e) => (
                  <tr key={e.id} className="border-b border-gray-100">
                    <td className="py-2 pr-3">
                      <span className="flex items-center gap-2">
                        <Avatar e={e} size="w-8 h-8 text-xs" />
                        {fullName(e)}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{e.employee_id}</td>
                    <td className="py-2 pr-3">{e.job_title}</td>
                    <td className="py-2 pr-3">{e.department?.name}</td>
                    <td className="py-2 pr-3">{e.mobile || e.phone || '-'}</td>
                    <td className="py-2 pr-3">
                      {e.reporting_manager ? `${e.reporting_manager.first_name} ${e.reporting_manager.last_name}` : '-'}
                    </td>
                    <td className="py-2 pr-3">{statusButton(e)}</td>
                    <td className="py-2 pr-3">{editButton(e)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

    </div>
  );
}
