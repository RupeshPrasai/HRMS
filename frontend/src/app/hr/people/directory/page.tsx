'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, subtreeOf, useSelectedCompanyId } from '@/lib/companyScope';
import { useDirectorySettings } from '@/lib/directory';
import { PageLoader } from '@/components/PageLoader';
import Directory, { DirectoryPerson } from '../employees/directory';
import OrgChart, { OrgPerson } from '../employees/org-chart';

type InCompany<T> = T & { companyId: string };
interface Organization {
  id: string;
  companies?: { id: string; name: string; parent_company_id?: string | null }[];
}

export default function CompanyDirectoryPage() {
  const selected = useSelectedCompanyId();
  const { settings, failed } = useDirectorySettings();
  const [people, setPeople] = useState<InCompany<DirectoryPerson>[]>([]);
  const [chart, setChart] = useState<InCompany<OrgPerson>[]>([]);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<'directory' | 'org'>('directory');
  const [search, setSearch] = useState('');
  const [focusId, setFocusId] = useState('');

  useEffect(() => {
    if (!settings) return;
    setLoading(true);
    Promise.all([
      settings.canViewDirectory ? apiClient.getDirectoryPeople().then((r) => r.data) : [],
      settings.canViewOrgChart ? apiClient.getDirectoryOrgChart().then((r) => r.data) : [],
      // Only needed to narrow the list to the company picked in the top bar.
      apiClient.getOrganizations().then((r) => r.data).catch(() => []),
    ])
      .then(([p, c, o]) => {
        setPeople(p);
        setChart(c);
        setOrgs(o);
        setError('');
      })
      .catch((e) => setError(getErrorMessage(e, 'Failed to load the directory')))
      .finally(() => setLoading(false));
  }, [settings]);

  // A company shows its own people and those of its subsidiaries.
  const companyIds = useMemo(() => {
    if (selected === ALL_COMPANIES) return null;
    const list = selected.startsWith(ORG_PREFIX)
      ? orgs.find((o) => ORG_PREFIX + o.id === selected)?.companies || []
      : subtreeOf(orgs.flatMap((o) => o.companies || []), selected);
    return new Set(list.map((c) => c.id));
  }, [orgs, selected]);
  const inScope = <T extends { companyId: string }>(rows: T[]) => (companyIds ? rows.filter((r) => companyIds.has(r.companyId)) : rows);

  if (failed) return <p className="p-6 text-sm text-red-700">Failed to load the directory settings.</p>;
  if (!settings) return <PageLoader />;

  const { canViewDirectory, canViewOrgChart } = settings;
  if (!canViewDirectory && !canViewOrgChart) return <p className="p-6 text-sm text-gray-600">The company directory is not available to you.</p>;
  const current = view === 'org' ? (canViewOrgChart ? 'org' : 'directory') : canViewDirectory ? 'directory' : 'org';

  const q = search.trim().toLowerCase();
  const matches = inScope(people).filter((p) => !q || `${p.name} ${p.title} ${p.department} ${p.email}`.toLowerCase().includes(q));

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900">Company Directory</h1>

      <div className="flex flex-wrap items-center gap-2 mt-4">
        {current === 'directory' && (
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the directory" className="w-72 px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm" />
        )}
        {canViewDirectory && canViewOrgChart && (
          <div className="ml-auto flex rounded-lg border border-gray-300 bg-white overflow-hidden">
            {([['directory', 'Directory'], ['org', 'Org chart']] as const).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setView(v);
                  setFocusId('');
                }}
                aria-pressed={current === v}
                className={`px-5 py-2.5 text-sm font-semibold ${current === v ? 'bg-indigo-100 text-indigo-800' : 'text-gray-900 hover:bg-gray-50'}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <div className="p-3 mt-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

      <div className="mt-4">
        {loading ? (
          <PageLoader />
        ) : current === 'org' ? (
          <div className="overflow-x-auto">
            <OrgChart people={inScope(chart)} focusId={focusId} />
          </div>
        ) : matches.length === 0 ? (
          <p className="text-center text-gray-500 text-sm py-10 bg-white rounded-xl border border-gray-200">No employees to show.</p>
        ) : (
          <Directory
            people={matches}
            fields={settings.fields}
            onViewInChart={
              canViewOrgChart
                ? (id) => {
                    setView('org');
                    setFocusId(id);
                  }
                : undefined
            }
          />
        )}
      </div>
    </div>
  );
}
