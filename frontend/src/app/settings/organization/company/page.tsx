'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ToastContainer, useToast } from '@/components/Toast';
import {
  CompanyProfileFields,
  PROFILE_FIELDS,
  ProfileForm,
  emptyProfileForm,
  inputClass,
  labelClass,
} from '@/components/CompanyProfileFields';
import { ALL_COMPANIES, ORG_PREFIX, subtreeOf, useSelectedCompanyId } from '@/lib/companyScope';
import { CompanyFormPanel, CompanyRecord, groupCompanies } from '@/components/CompanyFormPanel';

type Company = CompanyRecord;

interface Organization {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  abbreviation?: string;
  description?: string;
  logo_url?: string;
  website?: string;
  ownership?: string;
  org_size?: string;
  industry_type?: string;
  parent_company?: string;
  vat_pan_no?: string;
  registration_no?: string;
  org_head?: string;
  administrator?: string;
  established_on?: string;
  companies?: Company[];
}

type OrgFormState = ProfileForm & { parent_company: string };

type Editing =
  | { kind: 'org'; org?: Organization }
  | { kind: 'company'; org: Organization; company?: Company; parentId?: string };

const blankOrgForm = (): OrgFormState => ({ ...emptyProfileForm(), parent_company: '' });

const orgToForm = (org: Organization): OrgFormState => ({
  ...blankOrgForm(),
  name: org.name ?? '',
  abbreviation: org.abbreviation ?? '',
  email: org.email ?? '',
  phone: org.phone ?? '',
  ownership: org.ownership ?? '',
  org_size: org.org_size ?? '',
  industry_type: org.industry_type ?? '',
  parent_company: org.parent_company ?? '',
  vat_pan_no: org.vat_pan_no ?? '',
  registration_no: org.registration_no ?? '',
  org_head: org.org_head ?? '',
  administrator: org.administrator ?? '',
  established_on: org.established_on ? org.established_on.slice(0, 10) : '',
  description: org.description ?? '',
  address: org.address ?? '',
  city: org.city ?? '',
  country: org.country ?? '',
  website: org.website ?? '',
  logo_url: org.logo_url ?? '',
});

const orgPayload = (form: OrgFormState, org?: Organization) => {
  const entries = PROFILE_FIELDS.filter((f) => f !== 'legal_name')
    .map((f) => [f, form[f]] as [string, string])
    .concat([['parent_company', form.parent_company]]);
  const payload: Record<string, string | null> = Object.fromEntries(
    entries.filter(([, value]) => value.trim() !== '')
  );
  if (org && !form.logo_url && org.logo_url) payload.logo_url = null;
  return payload;
};

function CompanyCard({
  company,
  childrenOf,
  orgId,
  depth,
  onEdit,
  onAddChild,
}: {
  company: Company;
  childrenOf: Map<string, Company[]>;
  orgId: string;
  depth: number;
  onEdit: (company: Company) => void;
  onAddChild: (company: Company) => void;
}) {
  const children = childrenOf.get(company.id) || [];

  return (
    <div
      className={`p-4 rounded-lg border ${
        depth === 0 ? 'bg-blue-50 border-blue-200' : 'bg-white border-indigo-200'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {company.logo_url && (
            <img src={company.logo_url} alt="" className="w-10 h-10 rounded object-contain bg-white border border-gray-200 shrink-0" />
          )}
          <h5 className="font-semibold text-gray-900 truncate">{company.name}</h5>
        </div>
        <span
          className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${
            children.length > 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-500'
          }`}
        >
          {children.length > 0
            ? `${children.length} child ${children.length === 1 ? 'company' : 'companies'}`
            : 'No child companies'}
        </span>
      </div>
      <p className="text-sm text-gray-600">Code: {company.code}</p>
      {company.industry && <p className="text-sm text-gray-600">🏭 {company.industry}</p>}
      {company.email && <p className="text-sm text-gray-600">📧 {company.email}</p>}
      {company.phone && <p className="text-sm text-gray-600">📞 {company.phone}</p>}

      <div className="mt-2 flex items-center gap-4 text-sm font-semibold">
        <Link
          href={`/hr/organization/${orgId}/company/${company.id}?embedded=true`}
          className="text-indigo-600 hover:text-indigo-700"
        >
          View Details →
        </Link>
        <button onClick={() => onEdit(company)} className="text-blue-600 hover:text-blue-700">
          ✎ Edit
        </button>
        <button onClick={() => onAddChild(company)} className="text-green-600 hover:text-green-700">
          + Add Child
        </button>
      </div>

      {children.length > 0 && (
        <div className="mt-4 pl-4 border-l-2 border-indigo-200 space-y-3">
          {children.map((child) => (
            <CompanyCard
              key={child.id}
              company={child}
              childrenOf={childrenOf}
              orgId={orgId}
              depth={depth + 1}
              onEdit={onEdit}
              onAddChild={onAddChild}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CompanySettingsPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Editing | null>(null);
  const selectedCompanyId = useSelectedCompanyId();
  const [orgForm, setOrgForm] = useState<OrgFormState>(blankOrgForm());

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    if (isHydrated && isAuthenticated) {
      fetchOrganizations();
    }
  }, [isHydrated, isAuthenticated, router]);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getOrganizations();
      setOrganizations(response.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch organizations'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openOrgCreate = () => {
    setEditing({ kind: 'org' });
    setOrgForm(blankOrgForm());
    setError('');
  };

  const openOrgEdit = (org: Organization) => {
    setEditing({ kind: 'org', org });
    setOrgForm(orgToForm(org));
    setError('');
  };

  const closeForm = () => {
    setEditing(null);
    setOrgForm(blankOrgForm());
  };

  const replaceOrg = (orgId: string, change: (org: Organization) => Organization) =>
    setOrganizations((prev) => prev.map((org) => (org.id === orgId ? change(org) : org)));

  const handleOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || editing.kind !== 'org') return;

    try {
      if (!editing.org) {
        const response = await apiClient.createOrganization(orgPayload(orgForm));
        setOrganizations((prev) => [...prev, { ...response.data, companies: [] }]);
        addToast(`Organization "${orgForm.name}" added successfully!`, 'success');
      } else {
        const orgId = editing.org.id;
        const response = await apiClient.updateOrganization(orgId, orgPayload(orgForm, editing.org));
        replaceOrg(orgId, (org) => ({ ...org, ...response.data, companies: org.companies }));
        addToast(`Company "${orgForm.name}" updated successfully!`, 'success');
      }
      closeForm();
      setError('');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to save organization');
      setError(message);
      addToast(message, 'error');
      console.error(err);
    }
  };

  const orgScoped = selectedCompanyId.startsWith(ORG_PREFIX) &&
    organizations.some((o) => ORG_PREFIX + o.id === selectedCompanyId);
  const scoped = !orgScoped && selectedCompanyId !== ALL_COMPANIES &&
    organizations.some((o) => (o.companies || []).some((c) => c.id === selectedCompanyId));
  const visibleOrgs = orgScoped
    ? organizations.filter((o) => ORG_PREFIX + o.id === selectedCompanyId)
    : scoped
    ? organizations
        .filter((o) => (o.companies || []).some((c) => c.id === selectedCompanyId))
        .map((o) => ({ ...o, companies: subtreeOf(o.companies || [], selectedCompanyId) }))
    : organizations;

  const ownershipOptions = organizations.flatMap((o) => [
    o.ownership ?? '',
    ...(o.companies || []).map((c) => c.ownership ?? ''),
  ]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (editing?.kind === 'company') {
    const { org, company, parentId } = editing;
    return (
      <>
        <CompanyFormPanel
          orgId={org.id}
          orgName={org.name}
          companies={org.companies || []}
          company={company}
          parentId={parentId}
          ownershipOptions={ownershipOptions}
          onNotify={addToast}
          onCancel={closeForm}
          onSaved={(saved, mode) => {
            replaceOrg(org.id, (o) => ({
              ...o,
              companies:
                mode === 'created'
                  ? [...(o.companies || []), saved]
                  : (o.companies || []).map((c) => (c.id === saved.id ? { ...c, ...saved } : c)),
            }));
            closeForm();
          }}
        />
        <ToastContainer toasts={toasts} onClose={removeToast} />
      </>
    );
  }

  if (editing?.kind === 'org') {
    const isNewOrg = !editing.org;
    return (
      <div className="space-y-6 p-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {isNewOrg ? 'Add Organization' : 'Edit Company'}
          </h2>
          <p className="text-gray-600 mt-1">
            {isNewOrg ? 'Create a new organization' : editing.org!.name}
          </p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
        )}

        <form
          onSubmit={handleOrgSubmit}
          autoComplete="off"
          className="bg-white rounded-lg shadow-sm p-8 space-y-8"
        >
          <CompanyProfileFields
            form={orgForm}
            onChange={(patch) => setOrgForm((prev) => ({ ...prev, ...patch }))}
            onError={setError}
            ownershipOptions={ownershipOptions}
            infoExtra={
              <div>
                <label className={labelClass}>Parent Company</label>
                <input
                  type="text"
                  value={orgForm.parent_company}
                  onChange={(e) => setOrgForm({ ...orgForm, parent_company: e.target.value })}
                  className={inputClass}
                />
              </div>
            }
          />

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
            >
              {isNewOrg ? 'Add Organization' : 'Update Company'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-6 py-2 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition"
            >
              Cancel
            </button>
          </div>
        </form>
        <ToastContainer toasts={toasts} onClose={removeToast} />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Company Settings</h2>
          <p className="text-gray-600 mt-1">Manage your organization's companies</p>
        </div>
        <button
          onClick={openOrgCreate}
          className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Add Organization
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
      )}

      {visibleOrgs.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <p className="text-gray-600 text-lg">No organizations found</p>
        </div>
      ) : (
        visibleOrgs.map((org) => {
          const { roots, childrenOf } = groupCompanies(org.companies || []);
          return (
            <div key={org.id} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start mb-6 pb-6 border-b">
                <div className="flex items-start gap-4">
                  {org.logo_url && (
                    <img src={org.logo_url} alt="" className="w-16 h-16 rounded-lg object-contain bg-white border border-gray-200" />
                  )}
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">{org.name}</h3>
                    <p className="text-gray-600 mt-1">📧 {org.email}</p>
                    {org.phone && <p className="text-gray-600">📞 {org.phone}</p>}
                    {org.address && (
                      <p className="text-gray-600">
                        📍 {org.address}, {org.city}, {org.country}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openOrgEdit(org)}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 font-semibold"
                  >
                    ✎ Edit
                  </button>
                  <button
                    onClick={() => setEditing({ kind: 'company', org })}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 font-semibold"
                  >
                    + Add Company
                  </button>
                </div>
              </div>

              <h4 className="text-lg font-semibold text-gray-900 mb-4">Companies</h4>
              {roots.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {roots.map((company) => (
                    <CompanyCard
                      key={company.id}
                      company={company}
                      childrenOf={childrenOf}
                      orgId={org.id}
                      depth={0}
                      onEdit={(c) => setEditing({ kind: 'company', org, company: c })}
                      onAddChild={(c) => setEditing({ kind: 'company', org, parentId: c.id })}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 italic">No companies yet</p>
              )}
            </div>
          );
        })
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
