'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, subtreeOf, useSelectedCompanyId } from '@/lib/companyScope';
import { ToastContainer, useToast } from '@/components/Toast';
import ActionButtons from '@/components/ActionButtons';
import DatePicker from '@/components/DatePicker';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';

interface Company {
  id: string;
  name: string;
  code: string;
  parent_company_id?: string | null;
}

interface Organization {
  id: string;
  name: string;
  companies?: Company[];
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  company_id: string;
}

interface BusinessUnit {
  id: string;
  name: string;
  code: string;
  description: string | null;
  scope_type: 'ORGANIZATION' | 'COMPANY';
  company_id: string | null;
  parent_id: string | null;
  head_id: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
  effective_start: string;
  effective_end: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  company: { id: string; name: string } | null;
  parent: { id: string; name: string; code: string } | null;
  head: { id: string; first_name: string; last_name: string } | null;
  applicable_company_ids: string[];
}

interface FormState {
  name: string;
  code: string;
  description: string;
  scope: string; // 'ORG' or a company id
  parent_id: string;
  head_id: string;
  contact_email: string;
  contact_phone: string;
  effective_start: string;
  effective_end: string;
  status: 'ACTIVE' | 'INACTIVE';
  notes: string;
}

const ORG_SCOPE = 'ORG';
const today = () => new Date().toISOString().slice(0, 10);
const day = (iso: string) => iso.slice(0, 10);

const blankForm = (scope: string): FormState => ({
  name: '',
  code: '',
  description: '',
  scope,
  parent_id: '',
  head_id: '',
  contact_email: '',
  contact_phone: '',
  effective_start: today(),
  effective_end: '',
  status: 'ACTIVE',
  notes: '',
});

const toForm = (u: BusinessUnit): FormState => ({
  name: u.name,
  code: u.code,
  description: u.description || '',
  scope: u.scope_type === 'ORGANIZATION' ? ORG_SCOPE : u.company_id || '',
  parent_id: u.parent_id || '',
  head_id: u.head_id || '',
  contact_email: u.contact_email || '',
  contact_phone: u.contact_phone || '',
  effective_start: day(u.effective_start),
  effective_end: u.effective_end ? day(u.effective_end) : '',
  status: u.status,
  notes: u.notes || '',
});

const inputClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';
const areaClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none';
const labelClass = 'block text-sm font-medium text-gray-700 mb-2';
const hintClass = 'text-xs text-gray-500 mt-1.5';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-6 border-t border-gray-200 first:border-t-0 first:pt-0 space-y-4">
      <h3 className="text-base font-bold text-gray-900">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">{children}</div>
    </section>
  );
}

export default function BusinessUnitsSettingsPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [units, setUnits] = useState<BusinessUnit[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<{ editing?: BusinessUnit } | null>(null);
  const [form, setForm] = useState<FormState>(blankForm(ORG_SCOPE));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const org =
    organizations.find((o) =>
      selectedCompanyId.startsWith(ORG_PREFIX)
        ? ORG_PREFIX + o.id === selectedCompanyId
        : (o.companies || []).some((c) => c.id === selectedCompanyId)
    ) || organizations[0];
  const companies = useMemo(() => org?.companies || [], [org]);
  const companyById = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);

  // Top-bar selection: a company id narrows the list; "all"/organization shows everything.
  const filterCompanyId =
    selectedCompanyId !== ALL_COMPANIES && !selectedCompanyId.startsWith(ORG_PREFIX) ? selectedCompanyId : '';

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    if (isHydrated && isAuthenticated) {
      apiClient
        .getOrganizations()
        .then((res) => setOrganizations(res.data))
        .catch((err) => {
          setError(getErrorMessage(err, 'Failed to load organizations'));
          setLoading(false);
        });
      apiClient
        .getEmployees()
        .then((res) => setEmployees(res.data))
        .catch(() => setEmployees([]));
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    if (org?.id) load(org.id, filterCompanyId);
  }, [org?.id, filterCompanyId]);

  const load = async (orgId: string, companyId: string) => {
    try {
      setLoading(true);
      const res = await apiClient.getBusinessUnits(orgId, companyId || undefined);
      setUnits(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load business units'));
    } finally {
      setLoading(false);
    }
  };

  /** Companies a scope value covers: all, or a company plus its subsidiaries. */
  const scopeCompanyIds = (scope: string): string[] =>
    scope === ORG_SCOPE ? companies.map((c) => c.id) : scope ? subtreeOf(companies, scope).map((c) => c.id) : [];

  const scopeLabel = (u: Pick<BusinessUnit, 'scope_type' | 'company_id' | 'company'>) => {
    if (u.scope_type === 'ORGANIZATION') return { text: 'All Companies', note: `${companies.length} companies` };
    const subs = u.company_id ? subtreeOf(companies, u.company_id).length - 1 : 0;
    return {
      text: u.company?.name || '—',
      note: subs > 0 ? `+ ${subs} subsidiar${subs === 1 ? 'y' : 'ies'}` : 'This company only',
    };
  };

  // Ordered company options, children indented under their parent.
  const companyOptions = useMemo(() => {
    const rows: { company: Company; depth: number; subs: number }[] = [];
    const visit = (parentId: string | null, depth: number) => {
      companies
        .filter((c) => (c.parent_company_id || null) === parentId)
        .forEach((c) => {
          rows.push({ company: c, depth, subs: subtreeOf(companies, c.id).length - 1 });
          visit(c.id, depth + 1);
        });
    };
    visit(null, 0);
    // Companies whose parent is missing from the list still need to appear.
    companies.filter((c) => !rows.some((r) => r.company.id === c.id)).forEach((c) => rows.push({ company: c, depth: 0, subs: 0 }));
    return rows;
  }, [companies]);

  const applicable = useMemo(() => scopeCompanyIds(form.scope), [form.scope, companies]);

  const scopeHint = () => {
    if (form.scope === ORG_SCOPE) return `Applies to all ${companies.length} companies in ${org?.name}.`;
    const c = companyById.get(form.scope);
    if (!c) return 'Select where this business unit applies.';
    const subs = applicable.length - 1;
    return subs > 0
      ? `Applies to ${c.name} and its ${subs} subsidiar${subs === 1 ? 'y' : 'ies'}.`
      : `Applies to ${c.name} only.`;
  };

  // Units that may be the parent: must cover every company this one covers, and not be itself/descendant.
  const parentOptions = useMemo(() => {
    const selfId = view?.editing?.id;
    const blocked = new Set<string>();
    if (selfId) {
      blocked.add(selfId);
      let grew = true;
      while (grew) {
        grew = false;
        units.forEach((u) => {
          if (u.parent_id && blocked.has(u.parent_id) && !blocked.has(u.id)) {
            blocked.add(u.id);
            grew = true;
          }
        });
      }
    }
    return units.filter(
      (u) => !blocked.has(u.id) && applicable.every((id) => u.applicable_company_ids.includes(id))
    );
  }, [units, applicable, view]);

  const headOptions = useMemo(
    () => employees.filter((e) => applicable.includes(e.company_id)),
    [employees, applicable]
  );

  const openCreate = () => {
    const scope = filterCompanyId && companyById.has(filterCompanyId) ? filterCompanyId : ORG_SCOPE;
    setForm(blankForm(scope));
    setFormError('');
    setView({});
  };

  const openEdit = (u: BusinessUnit) => {
    setForm(toForm(u));
    setFormError('');
    setView({ editing: u });
  };

  const changeScope = (scope: string) => {
    const covered = scopeCompanyIds(scope);
    setForm((f) => {
      const parent = units.find((u) => u.id === f.parent_id);
      const head = employees.find((e) => e.id === f.head_id);
      return {
        ...f,
        scope,
        // Drop selections that no longer fit the new scope.
        parent_id: parent && covered.every((id) => parent.applicable_company_ids.includes(id)) ? f.parent_id : '',
        head_id: head && covered.includes(head.company_id) ? f.head_id : '',
      };
    });
  };

  const handleSave = async () => {
    if (!org) return;
    if (!form.name.trim()) return setFormError('Business Unit Name is required');
    if (!form.code.trim()) return setFormError('Business Unit Code is required');
    if (!form.scope) return setFormError('Legal Entity is required');
    if (!form.effective_start) return setFormError('Effective Start Date is required');
    if (form.effective_end && form.effective_end < form.effective_start) {
      return setFormError('Effective End Date must not be before the Effective Start Date');
    }
    if (form.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email.trim())) {
      return setFormError('Business Unit Contact Email is not a valid email address');
    }

    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim(),
      scope_type: form.scope === ORG_SCOPE ? 'ORGANIZATION' : 'COMPANY',
      company_id: form.scope === ORG_SCOPE ? null : form.scope,
      parent_id: form.parent_id || null,
      head_id: form.head_id || null,
      contact_email: form.contact_email.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
      effective_start: form.effective_start,
      effective_end: form.effective_end || null,
      status: form.status,
      notes: form.notes.trim() || null,
    };

    try {
      setSaving(true);
      if (view?.editing) {
        await apiClient.updateBusinessUnit(org.id, view.editing.id, payload);
        addToast(`Business unit "${payload.name}" updated successfully!`, 'success');
      } else {
        await apiClient.createBusinessUnit(org.id, payload);
        addToast(`Business unit "${payload.name}" created successfully!`, 'success');
      }
      setView(null);
      await load(org.id, filterCompanyId);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to save business unit');
      setFormError(message);
      addToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (u: BusinessUnit) => {
    confirm(
      {
        title: 'Delete Business Unit',
        message: `Are you sure you want to delete "${u.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteBusinessUnit(org!.id, u.id);
          addToast('Business unit deleted successfully!', 'success');
          await load(org!.id, filterCompanyId);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete business unit'), 'error');
        }
      }
    );
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  // ---------- Form view ----------
  if (view) {
    return (
      <div className="p-6">
        <div className="w-full bg-white border border-gray-200 rounded-3xl shadow-sm p-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {view.editing ? 'Edit Business Unit' : 'Create Business Unit'}
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Organization Management / Business Units / {view.editing ? 'Edit' : 'Create'}
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                view.editing ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'
              }`}
            >
              {view.editing ? 'Editing' : 'New Record'}
            </span>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>
          )}

          <div className="mb-6">
            <h3 className="text-sm font-bold text-gray-900">Business Unit Information</h3>
            <p className="text-xs text-gray-500">Create a new operating unit within your organization.</p>
          </div>

          <Section title="1. Basic Information">
            <div>
              <label className={labelClass}>Business Unit Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                autoComplete="off"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Technology"
                className={inputClass}
              />
              <p className={hintClass}>Example: Technology, Hospitality, Travel, Finance</p>
            </div>
            <div>
              <label className={labelClass}>Business Unit Code <span className="text-red-500">*</span></label>
              <input
                type="text"
                autoComplete="off"
                value={form.code}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                placeholder="BU-001"
                className={inputClass}
              />
              <p className={hintClass}>Unique code used for identification and integration.</p>
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Technology and software development operations"
                className={areaClass}
              />
            </div>
          </Section>

          <Section title="2. Organization Assignment">
            <div>
              <label className={labelClass}>Legal Entity <span className="text-red-500">*</span></label>
              <select value={form.scope} onChange={(e) => changeScope(e.target.value)} className={inputClass}>
                <option value={ORG_SCOPE}>All Organization{org ? ` – ${org.name}` : ''} (every company)</option>
                {companyOptions.map(({ company, depth, subs }) => (
                  <option key={company.id} value={company.id}>
                    {'\u00A0\u00A0\u00A0'.repeat(depth)}
                    {depth > 0 ? '└ ' : ''}
                    {company.name}
                    {subs > 0 ? ` (incl. ${subs} subsidiar${subs === 1 ? 'y' : 'ies'})` : ' (only)'}
                  </option>
                ))}
              </select>
              <p className={hintClass}>{scopeHint()}</p>
            </div>
            <div>
              <label className={labelClass}>Parent Business Unit</label>
              <select value={form.parent_id} onChange={(e) => set('parent_id', e.target.value)} className={inputClass}>
                <option value="">None – Root Business Unit</option>
                {parentOptions.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.code})
                  </option>
                ))}
              </select>
              <p className={hintClass}>Optional. Use for nested business-unit structures.</p>
            </div>
          </Section>

          <Section title="3. Business Unit Leadership">
            <div>
              <label className={labelClass}>Head of Unit</label>
              <select value={form.head_id} onChange={(e) => set('head_id', e.target.value)} className={inputClass}>
                <option value="">Not assigned</option>
                {headOptions.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.first_name} {e.last_name}
                  </option>
                ))}
              </select>
              <p className={hintClass}>
                Responsible person for the business unit. One person per effective record.
                {headOptions.length === 0 && ' No employees found in the selected companies.'}
              </p>
            </div>
            <div>
              <label className={labelClass}>Business Unit Contact Email</label>
              <input
                type="email"
                autoComplete="off"
                value={form.contact_email}
                onChange={(e) => set('contact_email', e.target.value)}
                placeholder="technology@company.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Contact Phone</label>
              <input
                type="tel"
                autoComplete="off"
                value={form.contact_phone}
                onChange={(e) => set('contact_phone', e.target.value)}
                placeholder="+977"
                className={inputClass}
              />
            </div>
          </Section>

          <Section title="4. Effective Dating & Status">
            <div>
              <label className={labelClass}>Effective Start Date <span className="text-red-500">*</span></label>
              <DatePicker value={form.effective_start} onChange={(v) => set('effective_start', v)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Effective End Date</label>
              <DatePicker
                value={form.effective_end}
                min={form.effective_start || undefined}
                onChange={(v) => set('effective_end', v)}
                className={inputClass}
              />
              <p className={hintClass}>Leave empty for no end date.</p>
            </div>
            <div className="md:col-span-2">
              <span className={labelClass}>Status <span className="text-red-500">*</span></span>
              <div className="flex gap-6 text-sm text-gray-800">
                {(['ACTIVE', 'INACTIVE'] as const).map((s) => (
                  <label key={s} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="bu-status"
                      checked={form.status === s}
                      onChange={() => set('status', s)}
                      className="accent-black w-4 h-4"
                    />
                    {s === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </label>
                ))}
              </div>
            </div>
          </Section>

          <Section title="5. Additional Information">
            <div className="md:col-span-2">
              <label className={labelClass}>Internal Notes</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                placeholder="Additional internal notes..."
                className={areaClass}
              />
            </div>
          </Section>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setView(null)}
              className="px-5 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-full hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-full hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : view.editing ? 'Save Changes' : 'Create Business Unit'}
            </button>
          </div>
        </div>
        <ToastContainer toasts={toasts} onClose={removeToast} />
      </div>
    );
  }

  // ---------- List view ----------
  const filterName = filterCompanyId ? companyById.get(filterCompanyId)?.name : '';

  return (
    <div className="space-y-6 p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900">🏢 Business Units</h2>
            <p className="text-sm text-gray-500">
              {filterName
                ? `Business units applicable to ${filterName}`
                : `All business units${org ? ` in ${org.name}` : ''}`}
            </p>
          </div>
          <button
            onClick={openCreate}
            disabled={!org}
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
          >
            Create New
          </button>
        </div>

        {error && <div className="m-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs font-semibold text-gray-700">
            <tr>
              <th className="px-6 py-3">Code</th>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Applies To</th>
              <th className="px-6 py-3">Parent</th>
              <th className="px-6 py-3">Head of Unit</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-10"><PageLoader className="py-6" /></td>
              </tr>
            ) : units.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                  No business units yet. Click "Create New" to add one.
                </td>
              </tr>
            ) : (
              units.map((u) => {
                const scope = scopeLabel(u);
                return (
                  <tr key={u.id} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-3 font-mono text-xs text-gray-700">{u.code}</td>
                    <td className="px-6 py-3">
                      <button onClick={() => openEdit(u)} className="text-indigo-600 hover:underline text-left">
                        {u.name}
                      </button>
                    </td>
                    <td className="px-6 py-3">
                      <div className="text-gray-800">{scope.text}</div>
                      <div className="text-xs text-gray-500">{scope.note}</div>
                    </td>
                    <td className="px-6 py-3 text-gray-700">{u.parent ? u.parent.name : '—'}</td>
                    <td className="px-6 py-3 text-gray-700">
                      {u.head ? `${u.head.first_name} ${u.head.last_name}` : '—'}
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          u.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {u.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex justify-end">
                        <ActionButtons onEdit={() => openEdit(u)} onDelete={() => handleDelete(u)} />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-500 text-right">
          {units.length} business {units.length === 1 ? 'unit' : 'units'}
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
