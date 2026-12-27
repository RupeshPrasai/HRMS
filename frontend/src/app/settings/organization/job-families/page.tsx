'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import { ToastContainer, useToast } from '@/components/Toast';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import { LoadingSpinner, InlineLoadingSpinner } from '@/components/LoadingSpinner';
import DatePicker from '@/components/DatePicker';
import SelectWithAdd from '@/components/SelectWithAdd';

interface JobFamily {
  id: string;
  code: string;
  name: string;
  description: string | null;
  job_family_type: string | null;
  parent_job_family_id: string | null;
  business_unit_id: string | null;
  division_id: string | null;
  department_id: string | null;
  job_level_range: string | null;
  job_family_owner_id: string | null;
  hr_business_partner_id: string | null;
  effective_from: string | null;
  effective_to: string | null;
  status: string;
  company_id: string | null;
  created_at: string;
}

interface Organization {
  id: string;
  name: string;
  companies?: { id: string }[];
}

interface FormState {
  code: string;
  name: string;
  description: string;
  job_family_type: string;
  parent_job_family_id: string;
  business_unit_id: string;
  division_id: string;
  department_id: string;
  job_level_range: string;
  job_family_owner_id: string;
  hr_business_partner_id: string;
  effective_from: string;
  effective_to: string;
  status: string;
}

const blankForm = (): FormState => ({
  code: '',
  name: '',
  description: '',
  job_family_type: '',
  parent_job_family_id: '',
  business_unit_id: '',
  division_id: '',
  department_id: '',
  job_level_range: '',
  job_family_owner_id: '',
  hr_business_partner_id: '',
  effective_from: '',
  effective_to: '',
  status: 'ACTIVE',
});

const toForm = (jf: JobFamily): FormState => ({
  code: jf.code,
  name: jf.name,
  description: jf.description || '',
  job_family_type: jf.job_family_type || '',
  parent_job_family_id: jf.parent_job_family_id || '',
  business_unit_id: jf.business_unit_id || '',
  division_id: jf.division_id || '',
  department_id: jf.department_id || '',
  job_level_range: jf.job_level_range || '',
  job_family_owner_id: jf.job_family_owner_id || '',
  hr_business_partner_id: jf.hr_business_partner_id || '',
  effective_from: jf.effective_from ? jf.effective_from.slice(0, 10) : '',
  effective_to: jf.effective_to ? jf.effective_to.slice(0, 10) : '',
  status: jf.status,
});

const inputClass = 'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';
const areaClass = 'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none';
const labelClass = 'block text-xs font-semibold text-gray-700 mb-1.5';
const hintClass = 'text-xs text-gray-500 mt-1.5';
const Req = () => <span className="text-red-500">*</span>;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="py-6 border-t border-gray-200 first:border-t-0 first:pt-0 space-y-4">
      <div>
        <h3 className="text-base font-bold text-gray-900">{title}</h3>
        {hint && <p className={hintClass}>{hint}</p>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">{children}</div>
    </section>
  );
}

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: 'bg-green-50 text-green-700',
  INACTIVE: 'bg-gray-100 text-gray-600',
  DRAFT: 'bg-amber-50 text-amber-700',
};

export default function JobFamiliesPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [families, setFamilies] = useState<JobFamily[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<{ editing?: JobFamily } | null>(null);
  const [form, setForm] = useState<FormState>(blankForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const org = organizations.find((o) =>
    selectedCompanyId.startsWith(ORG_PREFIX)
      ? ORG_PREFIX + o.id === selectedCompanyId
      : (o.companies || []).some((c) => c.id === selectedCompanyId)
  ) || organizations[0];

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
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    if (org?.id) loadFamilies(org.id);
  }, [org?.id]);

  const loadFamilies = async (orgId: string) => {
    try {
      setLoading(true);
      const res = await apiClient.getJobFamilies(orgId);
      setFamilies(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load job families'));
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setForm(blankForm());
    setFormError('');
    setView({});
  };

  const openEdit = (jf: JobFamily) => {
    setForm(toForm(jf));
    setFormError('');
    setView({ editing: jf });
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (status: string) => {
    if (!org) return;
    if (!form.code.trim()) return setFormError('Job Family Code is required');
    if (!form.name.trim()) return setFormError('Job Family Name is required');

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      job_family_type: form.job_family_type || undefined,
      parent_job_family_id: form.parent_job_family_id || undefined,
      business_unit_id: form.business_unit_id || undefined,
      division_id: form.division_id || undefined,
      department_id: form.department_id || undefined,
      job_level_range: form.job_level_range || undefined,
      job_family_owner_id: form.job_family_owner_id || undefined,
      hr_business_partner_id: form.hr_business_partner_id || undefined,
      effective_from: form.effective_from || undefined,
      effective_to: form.effective_to || undefined,
      status,
    };

    const executeUpdate = async () => {
      try {
        setSaving(true);
        if (view?.editing) {
          await apiClient.updateJobFamily(org.id, view.editing.id, payload);
          addToast(`Job family "${payload.name}" updated successfully!`, 'success');
        } else {
          await apiClient.createJobFamily(org.id, payload);
          addToast(`Job family "${payload.name}" created successfully!`, 'success');
        }
        setView(null);
        await loadFamilies(org.id);
      } catch (err) {
        const message = getErrorMessage(err, 'Failed to save job family');
        setFormError(message);
        addToast(message, 'error');
      } finally {
        setSaving(false);
      }
    };

    if (view?.editing) {
      await executeUpdate();
    } else {
      confirm(
        {
          title: 'Create Job Family',
          message: `Are you sure you want to create job family "${payload.name}"?`,
          confirmText: 'Create',
          isDangerous: false,
        },
        executeUpdate
      );
    }
  };

  const handleDelete = (jf: JobFamily) => {
    confirm(
      {
        title: 'Delete Job Family',
        message: `Are you sure you want to delete "${jf.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteJobFamily(org!.id, jf.id);
          addToast('Job family deleted successfully!', 'success');
          await loadFamilies(org!.id);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete job family'), 'error');
        }
      }
    );
  };

  if (view) {
    const editing = view.editing;
    const parentFamilies = families.filter((f) => f.id !== editing?.id);

    return (
      <div className="p-6">
        <div className="w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit Job Family' : 'Create Job Family'}</h2>
              <p className="text-xs text-gray-500 mt-1">
                Organization Setup / Job Architecture / Job Families / {editing ? 'Edit' : 'Create'}
              </p>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${editing ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'}`}>
              {editing ? 'Editing' : 'New Record'}
            </span>
          </div>

          {formError && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>}

          <Section title="1. Basic Information">
            <div>
              <label className={labelClass}>Job Family Code <Req /></label>
              <input type="text" value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="JF-ENG-001" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Job Family Name <Req /></label>
              <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Engineering" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Job Family Type</label>
              <SelectWithAdd
                storageKey="job-family.types"
                defaults={['Professional', 'Support', 'Management', 'Executive']}
                value={form.job_family_type}
                onChange={(v) => set('job_family_type', v)}
                placeholder="Select type"
                noun="job family type"
                inputClass={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Parent Job Family</label>
              <select value={form.parent_job_family_id} onChange={(e) => set('parent_job_family_id', e.target.value)} className={inputClass}>
                <option value="">Select parent</option>
                {parentFamilies.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="All software engineering roles..." className={areaClass} />
            </div>
          </Section>

          <Section title="2. Organizational Mapping" hint="Organizational mapping can be optional when job families are shared across departments.">
            <div>
              <label className={labelClass}>Business Unit</label>
              <select value={form.business_unit_id} onChange={(e) => set('business_unit_id', e.target.value)} className={inputClass}>
                <option value="">Select business unit</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Division</label>
              <select value={form.division_id} onChange={(e) => set('division_id', e.target.value)} className={inputClass}>
                <option value="">Select division</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Department</label>
              <select value={form.department_id} onChange={(e) => set('department_id', e.target.value)} className={inputClass}>
                <option value="">Select department</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Job Level Range</label>
              <SelectWithAdd
                storageKey="job-family.levels"
                defaults={['Entry Level', 'Mid Level', 'Senior Level', 'Manager', 'Director', 'Executive']}
                value={form.job_level_range}
                onChange={(v) => set('job_level_range', v)}
                placeholder="Select range"
                noun="job level range"
                inputClass={inputClass}
              />
            </div>
          </Section>

          <Section title="3. Ownership & Classification">
            <div>
              <label className={labelClass}>Job Family Owner</label>
              <input type="text" value={form.job_family_owner_id} onChange={(e) => set('job_family_owner_id', e.target.value)} placeholder="Select responsible owner" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>HR Business Partner</label>
              <input type="text" value={form.hr_business_partner_id} onChange={(e) => set('hr_business_partner_id', e.target.value)} placeholder="Select HR partner" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Effective From</label>
              <DatePicker value={form.effective_from} onChange={(v) => set('effective_from', v)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Effective To</label>
              <DatePicker value={form.effective_to} onChange={(v) => set('effective_to', v)} className={inputClass} />
            </div>
            <div className="md:col-span-2">
              <span className={labelClass}>Status</span>
              <div className="flex gap-6 text-sm text-gray-800 pt-2">
                {['ACTIVE', 'INACTIVE', 'DRAFT'].map((s) => (
                  <label key={s} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="status" checked={form.status === s} onChange={() => set('status', s)} className="accent-black w-4 h-4" />
                    {s === 'DRAFT' ? 'Draft' : s === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </label>
                ))}
              </div>
            </div>
          </Section>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button onClick={() => setView(null)} className="px-5 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={() => save(form.status)} disabled={saving} className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? (
                <>
                  <InlineLoadingSpinner /> Saving...
                </>
              ) : editing ? (
                'Save Changes'
              ) : (
                'Create Job Family'
              )}
            </button>
          </div>
        </div>

        <ToastContainer toasts={toasts} onClose={removeToast} />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900">👨‍💼 Job Families</h2>
            <p className="text-sm text-gray-500">Job families{org ? ` for ${org.name}` : ''}</p>
          </div>
          <button onClick={openCreate} disabled={!org} className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition disabled:opacity-50">
            Create New
          </button>
        </div>

        {error && <div className="m-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs font-semibold text-gray-700">
            <tr>
              <th className="px-6 py-3">Code</th>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center">
                  <PageLoader />
                </td>
              </tr>
            ) : families.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                  No job families yet. Click "Create New" to add one.
                </td>
              </tr>
            ) : (
              families.map((jf) => (
                <tr key={jf.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 text-gray-700 font-medium">{jf.code}</td>
                  <td className="px-6 py-3">
                    <button onClick={() => openEdit(jf)} className="text-indigo-600 hover:underline">
                      {jf.name}
                    </button>
                  </td>
                  <td className="px-6 py-3 text-gray-600">{jf.job_family_type || '—'}</td>
                  <td className="px-6 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[jf.status] || STATUS_STYLE.INACTIVE}`}>
                      {jf.status === 'ACTIVE' ? 'Active' : jf.status === 'DRAFT' ? 'Draft' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(jf)} className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition" title="Edit">
                      ✎
                    </button>
                    <button onClick={() => handleDelete(jf)} className="p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition" title="Delete">
                      🗑
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-500 text-right">
          {families.length} {families.length === 1 ? 'job family' : 'job families'}
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
