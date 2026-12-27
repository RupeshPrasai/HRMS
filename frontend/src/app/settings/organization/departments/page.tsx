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
import SelectWithAdd from '@/components/SelectWithAdd';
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
  status: string;
  applicable_company_ids: string[];
}

interface DivisionRef {
  id: string;
  name: string;
  code: string;
  company_id: string;
  business_unit_id: string;
  status: string;
}

interface CostCenter {
  id: string;
  name: string;
  code: string;
  company_id: string;
}

type Person = { id: string; first_name: string; last_name: string };

interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  company_id: string;
  division_id: string | null;
  parent_id: string | null;
  manager_id: string | null;
  budget_owner_id: string | null;
  cost_center_id: string | null;
  department_type: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  notes: string | null;
  effective_start: string;
  effective_end: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  company: { id: string; name: string };
  division: { id: string; name: string; code: string; business_unit: { id: string; name: string } } | null;
  parent: { id: string; name: string } | null;
  manager: Person | null;
  cost_center: { id: string; name: string; code: string } | null;
}

interface FormState {
  code: string;
  name: string;
  description: string;
  company_id: string;
  business_unit_id: string;
  division_id: string;
  parent_id: string;
  manager_id: string;
  budget_owner_id: string;
  cost_center_id: string;
  department_type: string;
  contact_email: string;
  contact_phone: string;
  effective_start: string;
  effective_end: string;
  status: 'ACTIVE' | 'INACTIVE';
  notes: string;
}

const DEPARTMENT_TYPES = ['Operational', 'Support', 'Administrative', 'Technical', 'Sales & Marketing'];
const today = () => new Date().toISOString().slice(0, 10);
const day = (iso: string) => iso.slice(0, 10);

const blankForm = (company_id: string): FormState => ({
  code: '',
  name: '',
  description: '',
  company_id,
  business_unit_id: '',
  division_id: '',
  parent_id: '',
  manager_id: '',
  budget_owner_id: '',
  cost_center_id: '',
  department_type: '',
  contact_email: '',
  contact_phone: '',
  effective_start: today(),
  effective_end: '',
  status: 'ACTIVE',
  notes: '',
});

const toForm = (d: Department): FormState => ({
  code: d.code,
  name: d.name,
  description: d.description || '',
  company_id: d.company_id,
  business_unit_id: d.division?.business_unit.id || '',
  division_id: d.division_id || '',
  parent_id: d.parent_id || '',
  manager_id: d.manager_id || '',
  budget_owner_id: d.budget_owner_id || '',
  cost_center_id: d.cost_center_id || '',
  department_type: d.department_type || '',
  contact_email: d.contact_email || '',
  contact_phone: d.contact_phone || '',
  effective_start: day(d.effective_start),
  effective_end: d.effective_end ? day(d.effective_end) : '',
  status: d.status,
  notes: d.notes || '',
});

const inputClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';
const areaClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none';
const labelClass = 'block text-sm font-medium text-gray-700 mb-2';
const hintClass = 'text-xs text-gray-500 mt-1.5';
const Req = () => <span className="text-red-500">*</span>;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-6 border-t border-gray-200 first:border-t-0 first:pt-0 space-y-4">
      <h3 className="text-base font-bold text-gray-900">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">{children}</div>
    </section>
  );
}

const personName = (p: { first_name: string; last_name: string }) => `${p.first_name} ${p.last_name}`;

export default function DepartmentsSettingsPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [units, setUnits] = useState<BusinessUnit[]>([]);
  const [divisions, setDivisions] = useState<DivisionRef[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<{ editing?: Department } | null>(null);
  const [form, setForm] = useState<FormState>(blankForm(''));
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
      const [depts, bus, divs, ccs] = await Promise.all([
        apiClient.getOrgDepartments(orgId, companyId || undefined),
        apiClient.getBusinessUnits(orgId),
        apiClient.getDivisions(orgId),
        apiClient.getCostCenters(orgId),
      ]);
      setDepartments(depts.data);
      setUnits(bus.data);
      setDivisions(divs.data);
      setCostCenters(ccs.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load departments'));
    } finally {
      setLoading(false);
    }
  };

  const companyOptions = useMemo(() => {
    const rows: { company: Company; depth: number }[] = [];
    const visit = (parentId: string | null, depth: number) => {
      companies
        .filter((c) => (c.parent_company_id || null) === parentId)
        .forEach((c) => {
          rows.push({ company: c, depth });
          visit(c.id, depth + 1);
        });
    };
    visit(null, 0);
    companies.filter((c) => !rows.some((r) => r.company.id === c.id)).forEach((c) => rows.push({ company: c, depth: 0 }));
    return rows;
  }, [companies]);

  const unitOptions = useMemo(
    () => units.filter((u) => u.status === 'ACTIVE' && u.applicable_company_ids.includes(form.company_id)),
    [units, form.company_id]
  );

  // Divisions of the legal entity, narrowed by the business unit when one is chosen.
  const divisionOptions = useMemo(
    () =>
      divisions.filter(
        (d) =>
          d.company_id === form.company_id &&
          d.status === 'ACTIVE' &&
          (!form.business_unit_id || d.business_unit_id === form.business_unit_id)
      ),
    [divisions, form.company_id, form.business_unit_id]
  );

  const parentOptions = useMemo(() => {
    const selfId = view?.editing?.id;
    const blocked = new Set<string>();
    if (selfId) {
      blocked.add(selfId);
      let grew = true;
      while (grew) {
        grew = false;
        departments.forEach((d) => {
          if (d.parent_id && blocked.has(d.parent_id) && !blocked.has(d.id)) {
            blocked.add(d.id);
            grew = true;
          }
        });
      }
    }
    return departments.filter(
      (d) => !blocked.has(d.id) && d.company_id === form.company_id && d.division_id === form.division_id
    );
  }, [departments, form.company_id, form.division_id, view]);

  const peopleOptions = useMemo(
    () => employees.filter((e) => e.company_id === form.company_id),
    [employees, form.company_id]
  );
  const costCenterOptions = useMemo(
    () => costCenters.filter((c) => c.company_id === form.company_id),
    [costCenters, form.company_id]
  );

  const openCreate = () => {
    setForm(blankForm(filterCompanyId && companyById.has(filterCompanyId) ? filterCompanyId : ''));
    setFormError('');
    setView({});
  };

  const openEdit = (d: Department) => {
    setForm(toForm(d));
    setFormError('');
    setView({ editing: d });
  };

  const changeCompany = (company_id: string) =>
    setForm((f) => ({
      ...f,
      company_id,
      business_unit_id: '',
      division_id: '',
      parent_id: '',
      manager_id: '',
      budget_owner_id: '',
      cost_center_id: '',
    }));

  const changeUnit = (business_unit_id: string) =>
    setForm((f) => {
      const keep = divisions.find((d) => d.id === f.division_id)?.business_unit_id === business_unit_id;
      return { ...f, business_unit_id, division_id: keep ? f.division_id : '', parent_id: keep ? f.parent_id : '' };
    });

  const changeDivision = (division_id: string) =>
    setForm((f) => ({
      ...f,
      division_id,
      // Picking a division also fills in its business unit.
      business_unit_id: divisions.find((d) => d.id === division_id)?.business_unit_id || f.business_unit_id,
      parent_id: '',
    }));

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    if (!org) return;
    if (!form.code.trim()) return setFormError('Department Code is required');
    if (!form.name.trim()) return setFormError('Department Name is required');
    if (!form.company_id) return setFormError('Legal Entity is required');
    if (!form.division_id) return setFormError('Division is required');
    if (!form.effective_start) return setFormError('Effective Start Date is required');
    if (form.effective_end && form.effective_end < form.effective_start) {
      return setFormError('Effective End Date must not be before the Effective Start Date');
    }
    if (form.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact_email.trim())) {
      return setFormError('Department Email is not a valid email address');
    }

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      company_id: form.company_id,
      division_id: form.division_id,
      parent_id: form.parent_id || null,
      manager_id: form.manager_id || null,
      budget_owner_id: form.budget_owner_id || null,
      cost_center_id: form.cost_center_id || null,
      department_type: form.department_type || null,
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
        await apiClient.updateOrgDepartment(org.id, view.editing.id, payload);
        addToast(`Department "${payload.name}" updated successfully!`, 'success');
      } else {
        await apiClient.createOrgDepartment(org.id, payload);
        addToast(`Department "${payload.name}" created successfully!`, 'success');
      }
      setView(null);
      await load(org.id, filterCompanyId);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to save department');
      setFormError(message);
      addToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (d: Department) => {
    confirm(
      {
        title: 'Delete Department',
        message: `Are you sure you want to delete "${d.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteOrgDepartment(org!.id, d.id);
          addToast('Department deleted successfully!', 'success');
          await load(org!.id, filterCompanyId);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete department'), 'error');
        }
      }
    );
  };

  // ---------- Form view ----------
  if (view) {
    const company = companyById.get(form.company_id);
    const peopleHint =
      form.company_id && peopleOptions.length === 0
        ? `No employees found in ${company?.name}.`
        : 'Employees of the selected legal entity.';
    return (
      <div className="p-6">
        <div className="w-full bg-white border border-gray-200 rounded-3xl shadow-sm p-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{view.editing ? 'Edit Department' : 'Create Department'}</h2>
              <p className="text-xs text-gray-500 mt-1">
                Organization Setup / Departments / {view.editing ? 'Edit' : 'Create'}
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

          <Section title="A. Basic Information">
            <div>
              <label className={labelClass}>Department Code <Req /></label>
              <input
                type="text"
                autoComplete="off"
                value={form.code}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                placeholder="DEP-001"
                className={inputClass}
              />
              <p className={hintClass}>Unique within the legal entity.</p>
            </div>
            <div>
              <label className={labelClass}>Department Name <Req /></label>
              <input
                type="text"
                autoComplete="off"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Human Resources"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Department Type</label>
              <SelectWithAdd
                storageKey="department-types"
                defaults={DEPARTMENT_TYPES}
                value={form.department_type}
                onChange={(v) => set('department_type', v)}
                placeholder="Select type"
                noun="department type"
                inputClass={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="What this department is responsible for"
                className={areaClass}
              />
            </div>
          </Section>

          <Section title="B. Organization Assignment">
            <div>
              <label className={labelClass}>Legal Entity <Req /></label>
              <select value={form.company_id} onChange={(e) => changeCompany(e.target.value)} className={inputClass}>
                <option value="">Select legal entity</option>
                {companyOptions.map(({ company: c, depth }) => (
                  <option key={c.id} value={c.id}>
                    {'\u00A0\u00A0\u00A0'.repeat(depth)}
                    {depth > 0 ? '└ ' : ''}
                    {c.name}
                  </option>
                ))}
              </select>
              <p className={hintClass}>The registered company this department belongs to.</p>
            </div>
            <div>
              <label className={labelClass}>Business Unit</label>
              <select
                value={form.business_unit_id}
                onChange={(e) => changeUnit(e.target.value)}
                disabled={!form.company_id}
                className={inputClass}
              >
                <option value="">{form.company_id ? 'Select business unit' : 'Select a legal entity first'}</option>
                {unitOptions.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.code})</option>
                ))}
              </select>
              <p className={hintClass}>Narrows the divisions below. Filled in automatically when you pick a division.</p>
            </div>
            <div>
              <label className={labelClass}>Division <Req /></label>
              <select
                value={form.division_id}
                onChange={(e) => changeDivision(e.target.value)}
                disabled={!form.company_id}
                className={inputClass}
              >
                <option value="">{form.company_id ? 'Select division' : 'Select a legal entity first'}</option>
                {divisionOptions.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>
              <p className={hintClass}>
                {form.company_id && divisionOptions.length === 0
                  ? 'No active division found for this selection. Create one first.'
                  : 'Active divisions of the selected legal entity.'}
              </p>
            </div>
            <div>
              <label className={labelClass}>Parent Department</label>
              <select
                value={form.parent_id}
                onChange={(e) => set('parent_id', e.target.value)}
                disabled={!form.division_id}
                className={inputClass}
              >
                <option value="">None – Top-level Department</option>
                {parentOptions.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>
              <p className={hintClass}>Optional. Same legal entity and division only.</p>
            </div>
          </Section>

          <Section title="C. Department Leadership">
            <div>
              <label className={labelClass}>Head of Department</label>
              <select
                value={form.manager_id}
                onChange={(e) => set('manager_id', e.target.value)}
                disabled={!form.company_id}
                className={inputClass}
              >
                <option value="">Not assigned</option>
                {peopleOptions.map((e) => (
                  <option key={e.id} value={e.id}>{personName(e)}</option>
                ))}
              </select>
              <p className={hintClass}>{peopleHint}</p>
            </div>
            <div>
              <label className={labelClass}>Budget Owner</label>
              <select
                value={form.budget_owner_id}
                onChange={(e) => set('budget_owner_id', e.target.value)}
                disabled={!form.company_id}
                className={inputClass}
              >
                <option value="">Not assigned</option>
                {peopleOptions.map((e) => (
                  <option key={e.id} value={e.id}>{personName(e)}</option>
                ))}
              </select>
            </div>
          </Section>

          <Section title="D. Cost Allocation">
            <div>
              <label className={labelClass}>Cost Center</label>
              <select
                value={form.cost_center_id}
                onChange={(e) => set('cost_center_id', e.target.value)}
                disabled={!form.company_id}
                className={inputClass}
              >
                <option value="">Select cost center</option>
                {costCenterOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
                ))}
              </select>
              <p className={hintClass}>
                {form.company_id && costCenterOptions.length === 0
                  ? `No cost centers found for ${company?.name}.`
                  : 'Optional. Cost centers of the selected legal entity.'}
              </p>
            </div>
          </Section>

          <Section title="E. Effective Dates & Status">
            <div>
              <label className={labelClass}>Effective Start Date <Req /></label>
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
              <span className={labelClass}>Status <Req /></span>
              <div className="flex gap-6 text-sm text-gray-800">
                {(['ACTIVE', 'INACTIVE'] as const).map((s) => (
                  <label key={s} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="department-status"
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

          <Section title="F. Additional Information">
            <div>
              <label className={labelClass}>Department Email</label>
              <input
                type="email"
                autoComplete="off"
                value={form.contact_email}
                onChange={(e) => set('contact_email', e.target.value)}
                placeholder="department@company.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Department Phone</label>
              <input
                type="tel"
                autoComplete="off"
                value={form.contact_phone}
                onChange={(e) => set('contact_phone', e.target.value)}
                placeholder="+977"
                className={inputClass}
              />
            </div>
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
              {saving ? 'Saving...' : view.editing ? 'Save Changes' : 'Create Department'}
            </button>
          </div>
        </div>
        <ToastContainer toasts={toasts} onClose={removeToast} />
      </div>
    );
  }

  // ---------- List view ----------
  const filterName = filterCompanyId ? companyById.get(filterCompanyId)?.name : '';
  const subs = filterCompanyId ? subtreeOf(companies, filterCompanyId).length - 1 : 0;

  return (
    <div className="space-y-6 p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900">🏬 Departments</h2>
            <p className="text-sm text-gray-500">
              {filterName
                ? `Departments of ${filterName}${subs > 0 ? ` and its ${subs} subsidiar${subs === 1 ? 'y' : 'ies'}` : ''}`
                : `All departments${org ? ` in ${org.name}` : ''}`}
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
              <th className="px-6 py-3">Legal Entity</th>
              <th className="px-6 py-3">Division</th>
              <th className="px-6 py-3">Parent</th>
              <th className="px-6 py-3">Head of Department</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-10"><PageLoader className="py-6" /></td>
              </tr>
            ) : departments.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-gray-500">
                  No departments yet. Click "Create New" to add one.
                </td>
              </tr>
            ) : (
              departments.map((d) => (
                <tr key={d.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-xs text-gray-700">{d.code}</td>
                  <td className="px-6 py-3">
                    <button onClick={() => openEdit(d)} className="text-indigo-600 hover:underline text-left">
                      {d.name}
                    </button>
                    {d.department_type && <div className="text-xs text-gray-500">{d.department_type}</div>}
                  </td>
                  <td className="px-6 py-3 text-gray-700">{d.company.name}</td>
                  <td className="px-6 py-3">
                    <div className="text-gray-700">{d.division ? d.division.name : '—'}</div>
                    {d.division && <div className="text-xs text-gray-500">{d.division.business_unit.name}</div>}
                  </td>
                  <td className="px-6 py-3 text-gray-700">{d.parent ? d.parent.name : '—'}</td>
                  <td className="px-6 py-3 text-gray-700">{d.manager ? personName(d.manager) : '—'}</td>
                  <td className="px-6 py-3">
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        d.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {d.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex justify-end">
                      <ActionButtons onEdit={() => openEdit(d)} onDelete={() => handleDelete(d)} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-500 text-right">
          {departments.length} {departments.length === 1 ? 'department' : 'departments'}
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
