'use client';

import { useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import {
  CompanyProfileFields,
  ProfileForm,
  emptyProfileForm,
  inputClass,
  labelClass,
} from '@/components/CompanyProfileFields';

export interface CompanyRecord {
  id: string;
  name: string;
  code: string;
  parent_company_id?: string | null;
  email?: string;
  phone?: string;
  legal_name?: string;
  abbreviation?: string;
  logo_url?: string;
  ownership?: string;
  org_size?: string;
  industry?: string;
  tax_id?: string;
  registration_number?: string;
  administrator?: string;
  org_head?: string;
  established_on?: string;
  description?: string;
  address?: string;
  city?: string;
  country?: string;
  website?: string;
}

type CompanyFormState = ProfileForm & { code: string; parent_company_id: string };

export function groupCompanies(companies: CompanyRecord[]) {
  const ids = new Set(companies.map((c) => c.id));
  const childrenOf = new Map<string, CompanyRecord[]>();
  const roots: CompanyRecord[] = [];

  for (const company of companies) {
    const parentId = company.parent_company_id;
    if (parentId && ids.has(parentId)) {
      childrenOf.set(parentId, [...(childrenOf.get(parentId) || []), company]);
    } else {
      roots.push(company);
    }
  }
  return { roots, childrenOf };
}

function parentChoices(companies: CompanyRecord[], excludeId?: string) {
  const { roots, childrenOf } = groupCompanies(companies);
  const rows: { company: CompanyRecord; depth: number }[] = [];
  const visit = (company: CompanyRecord, depth: number) => {
    if (company.id === excludeId) return;
    rows.push({ company, depth });
    (childrenOf.get(company.id) || []).forEach((child) => visit(child, depth + 1));
  };
  roots.forEach((root) => visit(root, 0));
  return rows;
}

const dateOnly = (value?: string) => (value ? value.slice(0, 10) : '');

const toForm = (company?: CompanyRecord, parentId = ''): CompanyFormState => ({
  ...emptyProfileForm(),
  code: company?.code ?? '',
  parent_company_id: company ? (company.parent_company_id ?? '') : parentId,
  name: company?.name ?? '',
  abbreviation: company?.abbreviation ?? '',
  legal_name: company?.legal_name ?? '',
  email: company?.email ?? '',
  phone: company?.phone ?? '',
  ownership: company?.ownership ?? '',
  org_size: company?.org_size ?? '',
  industry_type: company?.industry ?? '',
  vat_pan_no: company?.tax_id ?? '',
  registration_no: company?.registration_number ?? '',
  org_head: company?.org_head ?? '',
  administrator: company?.administrator ?? '',
  established_on: dateOnly(company?.established_on),
  description: company?.description ?? '',
  address: company?.address ?? '',
  city: company?.city ?? '',
  country: company?.country ?? '',
  website: company?.website ?? '',
  logo_url: company?.logo_url ?? '',
});

const toPayload = (form: CompanyFormState, existing?: CompanyRecord) => {
  const payload: Record<string, string | null> = Object.fromEntries(
    (
      [
        ['name', form.name],
        ['code', form.code],
        ['abbreviation', form.abbreviation],
        ['legal_name', form.legal_name],
        ['email', form.email],
        ['phone', form.phone],
        ['ownership', form.ownership],
        ['org_size', form.org_size],
        ['industry', form.industry_type],
        ['tax_id', form.vat_pan_no],
        ['registration_number', form.registration_no],
        ['org_head', form.org_head],
        ['administrator', form.administrator],
        ['established_on', form.established_on],
        ['description', form.description],
        ['address', form.address],
        ['city', form.city],
        ['country', form.country],
        ['website', form.website],
        ['logo_url', form.logo_url],
        ['parent_company_id', form.parent_company_id],
      ] as [string, string][]
    ).filter(([, value]) => value.trim() !== '')
  );
  if (existing) {
    if (!form.logo_url && existing.logo_url) payload.logo_url = null;
    if (!form.parent_company_id && existing.parent_company_id) payload.parent_company_id = null;
  }
  return payload;
};

interface Props {
  orgId: string;
  orgName: string;
  companies: CompanyRecord[];
  company?: CompanyRecord;
  parentId?: string;
  ownershipOptions?: string[];
  onSaved: (company: CompanyRecord, mode: 'created' | 'updated') => void;
  onCancel: () => void;
  onNotify?: (message: string, type: 'success' | 'error') => void;
}

export function CompanyFormPanel({
  orgId,
  orgName,
  companies,
  company,
  parentId = '',
  ownershipOptions,
  onSaved,
  onCancel,
  onNotify,
}: Props) {
  const [form, setForm] = useState<CompanyFormState>(() => toForm(company, parentId));
  const [error, setError] = useState('');

  const parentRows = parentChoices(companies, company?.id);
  const parentName = companies.find((c) => c.id === form.parent_company_id)?.name;

  const title = company ? 'Edit Company' : parentName ? 'Add Child Company' : 'Add Company';
  const subtitle = company
    ? company.name
    : parentName
      ? `Under ${parentName} · ${orgName}`
      : orgName;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (company) {
        const response = await apiClient.updateCompany(company.id, toPayload(form, company));
        onNotify?.(`Company "${form.name}" updated successfully!`, 'success');
        onSaved({ ...company, ...response.data }, 'updated');
      } else {
        const response = await apiClient.createCompany(orgId, toPayload(form));
        onNotify?.(`Company "${form.name}" added successfully!`, 'success');
        onSaved(response.data, 'created');
      }
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to save company');
      setError(message);
      onNotify?.(message, 'error');
      console.error(err);
    }
  };

  const infoExtra = (
    <>
      <div>
        <label className={labelClass}>Company Code *</label>
        <input
          type="text"
          value={form.code}
          autoComplete="off"
          onChange={(e) => setForm({ ...form, code: e.target.value })}
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass}>Parent Company</label>
        <select
          value={form.parent_company_id}
          onChange={(e) => setForm({ ...form, parent_company_id: e.target.value })}
          className={inputClass}
        >
          <option value="">None (top-level company)</option>
          {parentRows.map(({ company: c, depth }) => (
            <option key={c.id} value={c.id}>
              {`${'\u00A0\u00A0\u00A0'.repeat(depth)}${depth > 0 ? '↳ ' : ''}${c.name} (${c.code})`}
            </option>
          ))}
        </select>
      </div>
    </>
  );

  return (
    <div className="space-y-6 p-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        <p className="text-gray-600 mt-1">{subtitle}</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} autoComplete="off" className="bg-white rounded-lg shadow-sm p-8 space-y-8">
        <CompanyProfileFields
          form={form}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          onError={setError}
          showLegalName
          infoExtra={infoExtra}
          ownershipOptions={ownershipOptions}
        />

        <div className="flex gap-3">
          <button
            type="submit"
            className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
          >
            {company ? 'Update Company' : 'Add Company'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
