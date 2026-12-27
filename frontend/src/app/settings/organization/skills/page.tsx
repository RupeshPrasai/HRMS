'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import { ToastContainer, useToast } from '@/components/Toast';
import DatePicker from '@/components/DatePicker';
import SelectWithAdd from '@/components/SelectWithAdd';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import { LoadingSpinner, InlineLoadingSpinner } from '@/components/LoadingSpinner';

interface Level {
  level: number;
  name: string;
  description: string;
}

interface Skill {
  id: string;
  company_id: string | null;
  code: string;
  name: string;
  skill_type: string;
  category: string;
  description: string;
  keywords: string | null;
  skill_family: string | null;
  subcategory: string | null;
  related_skill_id: string | null;
  skill_owner: string | null;
  proficiency_scale: number;
  proficiency_levels: Level[];
  is_mandatory: boolean;
  required_for_recruitment: boolean;
  certification_required: boolean;
  periodic_reassessment: boolean;
  assessment_method: string | null;
  review_frequency: string | null;
  status: string;
  effective_from: string | null;
  is_critical: boolean;
}

interface Organization {
  id: string;
  name: string;
  companies?: { id: string; name: string; parent_company_id?: string | null }[];
}

interface FormState {
  company_id: string;
  skill_code: string;
  name: string;
  skill_type: string;
  category: string;
  description: string;
  keywords: string;
  skill_family: string;
  subcategory: string;
  related_skill_id: string;
  skill_owner: string;
  proficiency_scale: number;
  proficiency_levels: Level[];
  is_mandatory: boolean;
  required_for_recruitment: boolean;
  certification_required: boolean;
  periodic_reassessment: boolean;
  assessment_method: string;
  review_frequency: string;
  status: string;
  effective_from: string;
  is_critical: boolean;
}

const SKILL_TYPES = ['Technical', 'Behavioral', 'Functional', 'Leadership', 'Language'];
const CATEGORIES: Record<string, string[]> = {
  Technical: ['Technical Skills', 'Programming', 'Data & Analytics', 'Infrastructure', 'Design'],
  Behavioral: ['Communication', 'Teamwork', 'Problem Solving', 'Adaptability'],
  Functional: ['Finance & Accounting', 'Sales & Marketing', 'Operations', 'Human Resources', 'Legal & Compliance'],
  Leadership: ['People Management', 'Strategic Thinking', 'Decision Making'],
  Language: ['Spoken', 'Written'],
};
const FAMILIES = ['Software Development', 'Data & Analytics', 'Infrastructure', 'Customer Service', 'Finance', 'People Management'];
const SUBCATEGORIES = ['Web Development', 'Mobile Development', 'Databases', 'Cloud', 'Testing', 'Communication'];
const OWNERS = ['HR Department', 'Learning & Development', 'Talent Acquisition', 'Department Head', 'IT Department'];
const ASSESSMENT_METHODS = ['Manager Review', 'Self Assessment', '360° Feedback', 'Practical Test', 'Certification Exam', 'Interview'];
const REVIEW_FREQUENCIES = ['Quarterly', 'Half-yearly', 'Yearly', 'Every 2 years'];

const SCALES: Record<number, { name: string; description: string }[]> = {
  3: [
    { name: 'Beginner', description: 'Understands basic concepts' },
    { name: 'Intermediate', description: 'Works independently' },
    { name: 'Advanced', description: 'Handles complex tasks' },
  ],
  4: [
    { name: 'Beginner', description: 'Understands basic concepts' },
    { name: 'Intermediate', description: 'Works independently' },
    { name: 'Advanced', description: 'Handles complex tasks' },
    { name: 'Expert', description: 'Can mentor and lead others' },
  ],
  5: [
    { name: 'Awareness', description: 'Understands basic concepts' },
    { name: 'Basic', description: 'Performs tasks with guidance' },
    { name: 'Intermediate', description: 'Works independently' },
    { name: 'Advanced', description: 'Handles complex tasks' },
    { name: 'Expert', description: 'Can mentor and lead others' },
  ],
};

const levelsFor = (scale: number): Level[] => SCALES[scale].map((l, i) => ({ level: i + 1, ...l }));
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : '');

const blankForm = (company_id = ''): FormState => ({
  company_id,
  skill_code: '',
  name: '',
  skill_type: 'Technical',
  category: '',
  description: '',
  keywords: '',
  skill_family: '',
  subcategory: '',
  related_skill_id: '',
  skill_owner: '',
  proficiency_scale: 5,
  proficiency_levels: levelsFor(5),
  is_mandatory: false,
  required_for_recruitment: false,
  certification_required: false,
  periodic_reassessment: false,
  assessment_method: '',
  review_frequency: '',
  status: 'Active',
  effective_from: '',
  is_critical: false,
});

const toForm = (s: Skill): FormState => ({
  company_id: s.company_id || '',
  skill_code: s.code,
  name: s.name,
  skill_type: s.skill_type,
  category: s.category,
  description: s.description,
  keywords: s.keywords || '',
  skill_family: s.skill_family || '',
  subcategory: s.subcategory || '',
  related_skill_id: s.related_skill_id || '',
  skill_owner: s.skill_owner || '',
  proficiency_scale: s.proficiency_scale,
  proficiency_levels: s.proficiency_levels,
  is_mandatory: s.is_mandatory,
  required_for_recruitment: s.required_for_recruitment,
  certification_required: s.certification_required,
  periodic_reassessment: s.periodic_reassessment,
  assessment_method: s.assessment_method || '',
  review_frequency: s.review_frequency || '',
  status: s.status,
  effective_from: day(s.effective_from),
  is_critical: s.is_critical,
});

const inputClass =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';
const areaClass =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none';
const labelClass = 'block text-xs font-semibold text-gray-700 mb-1.5';
const hintClass = 'text-xs text-gray-500 mt-1.5';
const Req = () => <span className="text-red-500">*</span>;

const STATUS_STYLE: Record<string, string> = {
  Active: 'bg-green-50 text-green-700',
  Inactive: 'bg-gray-100 text-gray-600',
  Draft: 'bg-amber-50 text-amber-700',
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-6 border-t border-gray-200 first:border-t-0 first:pt-0 space-y-4">
      <h3 className="text-base font-bold text-gray-900">{title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">{children}</div>
    </section>
  );
}

export default function SkillsPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<{ editing?: Skill } | null>(null);
  const [form, setForm] = useState<FormState>(blankForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const org =
    organizations.find((o) =>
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

  const filterCompanyId =
    selectedCompanyId !== ALL_COMPANIES && !selectedCompanyId.startsWith(ORG_PREFIX) ? selectedCompanyId : '';

  // Company options, children indented under their parent.
  const companyOptions = useMemo(() => {
    const all = org?.companies || [];
    const rows: { id: string; name: string; depth: number }[] = [];
    const visit = (parentId: string | null, depth: number) => {
      all
        .filter((c) => (c.parent_company_id || null) === parentId)
        .forEach((c) => {
          rows.push({ id: c.id, name: c.name, depth });
          visit(c.id, depth + 1);
        });
    };
    visit(null, 0);
    return rows;
  }, [org]);

  useEffect(() => {
    if (org?.id) loadSkills(org.id);
  }, [org?.id, filterCompanyId]);

  const loadSkills = async (orgId: string) => {
    try {
      setLoading(true);
      const res = await apiClient.getSkills(orgId, filterCompanyId || undefined);
      setSkills(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load skills'));
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setForm(blankForm(filterCompanyId));
    setFormError('');
    setView({});
  };

  const openEdit = (s: Skill) => {
    setForm(toForm(s));
    setFormError('');
    setView({ editing: s });
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const setScale = (scale: number) =>
    setForm((f) => ({ ...f, proficiency_scale: scale, proficiency_levels: levelsFor(scale) }));

  const updateLevel = (i: number, patch: Partial<Level>) =>
    setForm((f) => ({
      ...f,
      proficiency_levels: f.proficiency_levels.map((l, idx) => (idx === i ? { ...l, ...patch } : l)),
    }));

  const save = async (status: string) => {
    if (!org) return;
    if (!form.company_id) return setFormError('Company is required');
    if (!form.skill_code.trim()) return setFormError('Skill Code is required');
    if (!form.name.trim()) return setFormError('Skill Name is required');
    if (!form.category) return setFormError('Skill Category is required');
    if (!form.description.trim()) return setFormError('Description is required');
    const unnamed = form.proficiency_levels.find((l) => !l.name.trim());
    if (unnamed) return setFormError(`Proficiency level ${unnamed.level} needs a name`);

    const payload = {
      ...form,
      skill_code: form.skill_code.trim(),
      name: form.name.trim(),
      status,
      related_skill_id: form.related_skill_id || undefined,
      effective_from: form.effective_from || undefined,
    };

    // Only ask for confirmation when creating new, not when editing
    const executeUpdate = async () => {
      try {
        setSaving(true);
        console.log('[Skills] Saving skill:', { isEditing: !!view?.editing, name: payload.name, orgId: org.id });

        if (view?.editing) {
          console.log('[Skills] Calling updateSkill API...');
          await apiClient.updateSkill(org.id, view.editing.id, payload);
          console.log('[Skills] updateSkill API succeeded');
          addToast(`Skill "${payload.name}" updated successfully!`, 'success');
        } else {
          console.log('[Skills] Calling createSkill API...');
          await apiClient.createSkill(org.id, payload);
          console.log('[Skills] createSkill API succeeded');
          addToast(
            status === 'Draft' ? `Skill "${payload.name}" saved as draft` : `Skill "${payload.name}" created successfully!`,
            'success'
          );
        }
        setView(null);
        await loadSkills(org.id);
      } catch (err) {
        console.error('[Skills] Save failed:', err);
        const message = getErrorMessage(err, 'Failed to save skill');
        setFormError(message);
        addToast(message, 'error');
      } finally {
        setSaving(false);
      }
    };

    if (view?.editing) {
      // When editing, save directly without confirmation
      await executeUpdate();
    } else {
      // When creating new, ask for confirmation first
      confirm(
        {
          title: 'Create Skill',
          message: `Are you sure you want to create skill "${payload.name}"?`,
          confirmText: 'Create',
          isDangerous: false,
        },
        executeUpdate
      );
    }
  };

  const handleDelete = (s: Skill) => {
    confirm(
      {
        title: 'Delete Skill',
        message: `Are you sure you want to delete "${s.name}"? It will also be removed from any job profiles. This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteSkill(org!.id, s.id);
          addToast('Skill deleted successfully!', 'success');
          await loadSkills(org!.id);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete skill'), 'error');
        }
      }
    );
  };

  /* ---------- Create / edit form (same layout as Divisions) ---------- */
  if (view) {
    const editing = view.editing;
    const otherSkills = skills.filter((s) => s.id !== editing?.id);

    const requirement = (key: 'is_mandatory' | 'required_for_recruitment' | 'certification_required' | 'periodic_reassessment', label: string) => (
      <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
        <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} className="accent-indigo-600 w-4 h-4" />
        {label}
      </label>
    );

    return (
      <div className="p-6">
        <div className="w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{editing ? 'Edit Skill' : 'Create Skill'}</h2>
              <p className="text-xs text-gray-500 mt-1">
                Organization Management / Skills / {editing ? 'Edit' : 'Create'}
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                editing ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'
              }`}
            >
              {editing ? 'Editing' : 'New Record'}
            </span>
          </div>

          {formError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>
          )}

          <Section title="A. Basic Information">
            <div>
              <label className={labelClass}>Company <Req /></label>
              <select value={form.company_id} onChange={(e) => set('company_id', e.target.value)} className={inputClass}>
                <option value="">Select company</option>
                {companyOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {'\u00A0\u00A0\u00A0'.repeat(c.depth)}
                    {c.depth > 0 ? '└ ' : ''}
                    {c.name}
                  </option>
                ))}
              </select>
              <p className={hintClass}>Visible to this company and its subsidiaries only.</p>
            </div>
            <div>
              <label className={labelClass}>Skill Code <Req /></label>
              <input
                type="text"
                autoComplete="off"
                value={form.skill_code}
                onChange={(e) => set('skill_code', e.target.value)}
                placeholder="e.g. SKL-TECH-001"
                className={inputClass}
              />
              <p className={hintClass}>Unique within the organization.</p>
            </div>
            <div>
              <label className={labelClass}>Skill Name <Req /></label>
              <input
                type="text"
                autoComplete="off"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. JavaScript"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Skill Type <Req /></label>
              <SelectWithAdd
                storageKey="skills.types"
                defaults={SKILL_TYPES}
                value={form.skill_type}
                onChange={(v) => setForm({ ...form, skill_type: v, category: '' })}
                placeholder="Select skill type"
                noun="skill type"
                inputClass={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Skill Category <Req /></label>
              <SelectWithAdd
                storageKey={`skills.categories.${form.skill_type || 'none'}`}
                defaults={CATEGORIES[form.skill_type] || []}
                value={form.category}
                onChange={(v) => set('category', v)}
                placeholder="Select category"
                noun="category"
                inputClass={inputClass}
              />
              <p className={hintClass}>Categories belong to the selected skill type.</p>
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Description <Req /></label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="e.g. Ability to develop applications using JavaScript."
                className={areaClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Keywords / Tags</label>
              <input
                type="text"
                value={form.keywords}
                onChange={(e) => set('keywords', e.target.value)}
                placeholder="e.g. JavaScript, ES6, Frontend"
                className={inputClass}
              />
              <p className={hintClass}>Separate keywords with commas.</p>
            </div>
          </Section>

          <Section title="B. Skill Classification">
            <div>
              <label className={labelClass}>Skill Family</label>
              <SelectWithAdd
                storageKey="skills.families"
                defaults={FAMILIES}
                value={form.skill_family}
                onChange={(v) => set('skill_family', v)}
                placeholder="Select family"
                noun="skill family"
                inputClass={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Subcategory</label>
              <SelectWithAdd
                storageKey="skills.subcategories"
                defaults={SUBCATEGORIES}
                value={form.subcategory}
                onChange={(v) => set('subcategory', v)}
                placeholder="Select subcategory"
                noun="subcategory"
                inputClass={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Related Skill</label>
              <select className={inputClass} value={form.related_skill_id} onChange={(e) => set('related_skill_id', e.target.value)}>
                <option value="">None</option>
                {otherSkills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <p className={hintClass}>Pick from skills already in the library.</p>
            </div>
            <div>
              <label className={labelClass}>Skill Owner</label>
              <SelectWithAdd
                storageKey="skills.owners"
                defaults={OWNERS}
                value={form.skill_owner}
                onChange={(v) => set('skill_owner', v)}
                placeholder="Select owner"
                noun="skill owner"
                inputClass={inputClass}
              />
            </div>
          </Section>

          <Section title="C. Proficiency Configuration">
            <div className="md:col-span-2">
              <span className={labelClass}>Proficiency Scale <Req /></span>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-800">
                {[
                  { n: 3, label: '3 Levels – Beginner, Intermediate, Advanced' },
                  { n: 4, label: '4 Levels' },
                  { n: 5, label: '5 Levels – Recommended' },
                ].map(({ n, label }) => (
                  <label key={n} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="scale"
                      checked={form.proficiency_scale === n}
                      onChange={() => setScale(n)}
                      className="accent-black w-4 h-4"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>
            <div className="md:col-span-2 space-y-3">
              {form.proficiency_levels.map((l, i) => (
                <div key={i} className="grid grid-cols-[28px_1fr_2fr] gap-3 items-center">
                  <span className="text-xs font-semibold text-center px-1 py-1.5 rounded-full bg-indigo-50 text-indigo-700">{l.level}</span>
                  <input
                    className={inputClass}
                    value={l.name}
                    onChange={(e) => updateLevel(i, { name: e.target.value })}
                    aria-label={`Level ${l.level} name`}
                  />
                  <input
                    className={inputClass}
                    value={l.description}
                    onChange={(e) => updateLevel(i, { description: e.target.value })}
                    aria-label={`Level ${l.level} description`}
                  />
                </div>
              ))}
            </div>
          </Section>

          <Section title="D. Skill Requirements">
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {requirement('is_mandatory', 'Mandatory skill')}
              {requirement('required_for_recruitment', 'Required for recruitment')}
              {requirement('certification_required', 'Certification required')}
              {requirement('periodic_reassessment', 'Periodic reassessment required')}
            </div>
            <div>
              <label className={labelClass}>Assessment Method</label>
              <SelectWithAdd
                storageKey="skills.assessmentMethods"
                defaults={ASSESSMENT_METHODS}
                value={form.assessment_method}
                onChange={(v) => set('assessment_method', v)}
                placeholder="Select method"
                noun="assessment method"
                inputClass={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Review Frequency</label>
              <SelectWithAdd
                storageKey="skills.reviewFrequencies"
                defaults={REVIEW_FREQUENCIES}
                value={form.review_frequency}
                onChange={(v) => set('review_frequency', v)}
                placeholder="Select frequency"
                noun="review frequency"
                inputClass={inputClass}
              />
            </div>
          </Section>

          <Section title="E. Status & Validity">
            <div>
              <label className={labelClass}>Effective From</label>
              <DatePicker value={form.effective_from} onChange={(v) => set('effective_from', v)} className={inputClass} />
            </div>
            <div>
              <span className={labelClass}>Status <Req /></span>
              <div className="flex gap-6 text-sm text-gray-800 pt-2">
                {['Active', 'Inactive', 'Draft'].map((s) => (
                  <label key={s} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="skill-status"
                      checked={form.status === s}
                      onChange={() => set('status', s)}
                      className="accent-black w-4 h-4"
                    />
                    {s}
                  </label>
                ))}
              </div>
            </div>
            <label className="md:col-span-2 flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_critical}
                onChange={(e) => set('is_critical', e.target.checked)}
                className="accent-indigo-600 w-4 h-4"
              />
              Mark as critical organizational skill
            </label>
          </Section>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setView(null)}
              className="px-5 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            {!editing && (
              <button
                onClick={() => save('Draft')}
                disabled={saving}
                className="px-5 py-2 border border-indigo-500 text-indigo-600 text-sm font-semibold rounded-lg hover:bg-indigo-50 disabled:opacity-50"
              >
                Save as Draft
              </button>
            )}
            <button
              onClick={() => save(form.status)}
              disabled={saving}
              className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <InlineLoadingSpinner /> Saving...
                </>
              ) : editing ? (
                'Save Changes'
              ) : (
                'Create Skill'
              )}
            </button>
          </div>
        </div>

        <ToastContainer toasts={toasts} onClose={removeToast} />
      </div>
    );
  }

  /* ---------- List ---------- */
  return (
    <div className="space-y-6 p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900">🎓 Skills</h2>
            <p className="text-sm text-gray-500">Skills library{org ? ` for ${org.name}` : ''}</p>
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
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Category</th>
              <th className="px-6 py-3">Scale</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center">
                  <PageLoader />
                </td>
              </tr>
            ) : skills.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                  No skills yet. Click "Create New" to add one.
                </td>
              </tr>
            ) : (
              skills.map((s) => (
                <tr key={s.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 text-gray-700">{s.code}</td>
                  <td className="px-6 py-3">
                    <button onClick={() => openEdit(s)} className="text-indigo-600 hover:underline">
                      {s.name}
                    </button>
                    {s.is_critical && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-600 font-medium">Critical</span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-gray-700">{s.skill_type}</td>
                  <td className="px-6 py-3 text-gray-700">{s.category}</td>
                  <td className="px-6 py-3 text-gray-700">{s.proficiency_scale} levels</td>
                  <td className="px-6 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[s.status] || STATUS_STYLE.Inactive}`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
                    <button
                      onClick={() => openEdit(s)}
                      className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition"
                      title="Edit skill"
                      aria-label="Edit skill"
                    >
                      ✎
                    </button>
                    <button
                      onClick={() => handleDelete(s)}
                      className="p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition"
                      title="Delete skill"
                      aria-label="Delete skill"
                    >
                      🗑
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-500 text-right">
          {skills.length} {skills.length === 1 ? 'skill' : 'skills'}
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
