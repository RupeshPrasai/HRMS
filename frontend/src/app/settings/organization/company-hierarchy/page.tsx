'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import CompanyHierarchyTree from '@/components/CompanyHierarchyTree';
import { ALL_COMPANIES, ORG_PREFIX, subtreeOf, useSelectedCompanyId } from '@/lib/companyScope';
import { CompanyFormPanel, CompanyRecord } from '@/components/CompanyFormPanel';
import { ToastContainer, useToast } from '@/components/Toast';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';

type Company = CompanyRecord & { child_companies?: Company[] };

interface Organization {
  id: string;
  name: string;
  ownership?: string;
  companies?: CompanyRecord[];
}

function nestCompanies(flat: CompanyRecord[]): Company[] {
  const byId = new Map<string, Company>(
    flat.map((c) => [c.id, { ...c, child_companies: [] as Company[] }])
  );
  const roots: Company[] = [];
  for (const company of byId.values()) {
    const parent = company.parent_company_id ? byId.get(company.parent_company_id) : undefined;
    if (parent) parent.child_companies!.push(company);
    else roots.push(company);
  }
  return roots;
}

export default function CompanyHierarchyPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<{
    orgId: string;
    company?: CompanyRecord;
    parentId?: string;
  } | null>(null);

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
      const res = await apiClient.getOrganizations();
      setOrganizations(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch organizations'));
    } finally {
      setLoading(false);
    }
  };

  const deleteCompany = async (companyId: string) => {
    try {
      await apiClient.deleteCompany(companyId);
      await fetchOrganizations();
      addToast('Company deleted successfully!', 'success');
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to delete company'), 'error');
    }
  };

  const handleDeleteCompany = (companyId: string) => {
    const all = organizations.flatMap((o) => o.companies || []);
    const name = all.find((c) => c.id === companyId)?.name ?? 'this company';
    const children = all.filter((c) => c.parent_company_id === companyId);
    confirm(
      {
        title: children.length ? 'Cannot Delete Company' : 'Delete Company',
        message: children.length
          ? `"${name}" cannot be deleted while it has child companies. Delete or move them first.`
          : `Are you sure you want to delete "${name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: children.length ? 'Close' : 'Cancel',
        isDangerous: true,
        confirmDisabled: children.length > 0,
        itemsLabel: `Child companies (${children.length})`,
        items: children.map((c) => c.name),
      },
      () => deleteCompany(companyId)
    );
  };

  // Which organizations / companies the top-bar selection makes visible.
  const hasCompany = (o: Organization, id: string) => (o.companies || []).some((c) => c.id === id);
  let visibleOrgs = organizations;
  if (selectedCompanyId.startsWith(ORG_PREFIX)) {
    const match = organizations.filter((o) => ORG_PREFIX + o.id === selectedCompanyId);
    if (match.length) visibleOrgs = match;
  } else if (selectedCompanyId !== ALL_COMPANIES && organizations.some((o) => hasCompany(o, selectedCompanyId))) {
    visibleOrgs = organizations
      .filter((o) => hasCompany(o, selectedCompanyId))
      .map((o) => ({ ...o, companies: subtreeOf(o.companies || [], selectedCompanyId) }));
  }

  const ownershipOptions = organizations
    .map((o) => o.ownership ?? '')
    .concat(organizations.flatMap((o) => (o.companies || []).map((c) => c.ownership ?? '')));

  if (panel) {
    const org = organizations.find((o) => o.id === panel.orgId);
    return (
      <>
        <CompanyFormPanel
          orgId={panel.orgId}
          orgName={org?.name ?? ''}
          companies={org?.companies || []}
          company={panel.company}
          parentId={panel.parentId}
          ownershipOptions={ownershipOptions}
          onNotify={addToast}
          onCancel={() => setPanel(null)}
          onSaved={async () => {
            setPanel(null);
            await fetchOrganizations();
          }}
        />
        <ToastContainer toasts={toasts} onClose={removeToast} />
      </>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const single = visibleOrgs.length === 1;
  const addRootButton = (orgId: string) => (
    <button
      onClick={() => setPanel({ orgId })}
      className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
    >
      ➕ Add Root Company
    </button>
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Company Hierarchy</h2>
          <p className="text-gray-600 mt-1">Visualize and manage your organization's company structure</p>
        </div>
        {single && addRootButton(visibleOrgs[0].id)}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
      )}

      {visibleOrgs.length === 0 && (
        <div className="bg-white rounded-lg shadow-md p-12 text-center text-gray-600">
          No organizations found
        </div>
      )}

      {visibleOrgs.map((org) => (
        <div key={org.id} className="space-y-3">
          {!single && (
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">{org.name}</h3>
              {addRootButton(org.id)}
            </div>
          )}
          <CompanyHierarchyTree
            companies={nestCompanies(org.companies || [])}
            orgId={org.id}
            onDelete={handleDeleteCompany}
            onAddChild={(parentId) => setPanel({ orgId: org.id, parentId })}
            onEdit={(id) =>
              setPanel({ orgId: org.id, company: (org.companies || []).find((c) => c.id === id) })
            }
          />
        </div>
      ))}

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog
        isOpen={isOpen}
        options={options}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </div>
  );
}
