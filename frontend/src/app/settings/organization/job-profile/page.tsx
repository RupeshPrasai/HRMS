'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import { ToastContainer, useToast } from '@/components/Toast';
import DatePicker from '@/components/DatePicker';
import SelectWithAdd from '@/components/SelectWithAdd';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import { LoadingSpinner, InlineLoadingSpinner } from '@/components/LoadingSpinner';

interface SkillOption {
  id: string;
  code: string;
  name: string;
  proficiency_scale: number;
  proficiency_levels: { level: number; name: string }[];
}

interface ProfileSkill {
  skill_id: string;
  required_level: number;
  is_mandatory: boolean;
}

interface JobProfile {
  id: string;
  code: string;
  title: string;
  job_family: string | null;
  job_level: string | null;
  employment_type: string;
  summary: string;
  responsibilities: string | null;
  qualifications: string | null;
  min_experience: number | null;
  max_experience: number | null;
  reports_to: string | null;
  status: string;
  effective_from: string | null;
  effective_to: string | null;
  job_purpose: string | null;
  job_category: string | null;
  decision_authority: string | null;
  has_direct_reports: boolean;
  kpis: string | null;
  min_education: string | null;
  field_of_study: string | null;
  certifications: string | null;
  competencies: string | null;
  job_grade: string | null;
  career_track: string | null;
  salary_min: number | null;
  salary_max: number | null;
  previous_profile: string | null;
  next_profile: string | null;
  business_units: string | null;
  locations: string | null;
  allow_inheritance: boolean;
  require_approval: boolean;
  skills: (ProfileSkill & { skill: { id: string; name: string; code: string } })[];
}

interface Organization {
  id: string;
  name: string;
  companies?: { id: string }[];
}

interface FormState {
  profile_code: string;
  title: string;
  job_family: string;
  job_level: string;
  employment_type: string;
  summary: string;
  responsibilities: string;
  qualifications: string;
  min_experience: string;
  max_experience: string;
  reports_to: string;
  status: string;
  effective_from: string;
  effective_to: string;
  job_purpose: string;
  job_category: string;
  decision_authority: string;
  has_direct_reports: boolean;
  kpis: string;
  min_education: string;
  field_of_study: string;
  certifications: string;
  competencies: Competency[];
  job_grade: string;
  career_track: string;
  salary_min: string;
  salary_max: string;
  previous_profile: string;
  next_profile: string;
  business_units: string;
  locations: string;
  allow_inheritance: boolean;
  require_approval: boolean;
  skills: ProfileSkill[];
}

interface Competency {
  name: string;
  level: string;
  required: boolean;
}

const TABS = ['Basic Information', 'Responsibilities', 'Qualifications', 'Skills & Competencies', 'Career & Grades', 'Settings'];
const EDUCATION = ['High School', 'Diploma', "Bachelor's Degree", "Master's Degree", 'Doctorate'];
const COMP_LEVELS = ['Basic', 'Intermediate', 'Advanced', 'Expert'];
const JOB_CATEGORIES = ['Technical', 'Managerial', 'Administrative', 'Operational', 'Professional'];
const CAREER_TRACKS = ['Individual Contributor', 'Management', 'Technical Specialist', 'Executive'];
const parseList = <T,>(raw: string | null): T[] => {
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Intern', 'Temporary'];
const JOB_LEVELS = ['Entry', 'Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Director', 'Executive'];
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : '');

const blankForm = (): FormState => ({
  profile_code: '',
  title: '',
  job_family: '',
  job_level: '',
  employment_type: 'Full-time',
  summary: '',
  responsibilities: '',
  qualifications: '',
  min_experience: '',
  max_experience: '',
  reports_to: '',
  status: 'Active',
  effective_from: '',
  effective_to: '',
  job_purpose: '',
  job_category: '',
  decision_authority: '',
  has_direct_reports: false,
  kpis: '',
  min_education: '',
  field_of_study: '',
  certifications: '',
  competencies: [],
  job_grade: '',
  career_track: '',
  salary_min: '',
  salary_max: '',
  previous_profile: '',
  next_profile: '',
  business_units: '',
  locations: '',
  allow_inheritance: true,
  require_approval: true,
  skills: [],
});

const toForm = (p: JobProfile): FormState => ({
  profile_code: p.code,
  title: p.title,
  job_family: p.job_family || '',
  job_level: p.job_level || '',
  employment_type: p.employment_type,
  summary: p.summary,
  responsibilities: p.responsibilities || '',
  qualifications: p.qualifications || '',
  min_experience: p.min_experience?.toString() ?? '',
  max_experience: p.max_experience?.toString() ?? '',
  reports_to: p.reports_to || '',
  status: p.status,
  effective_from: day(p.effective_from),
  effective_to: day(p.effective_to),
  job_purpose: p.job_purpose || '',
  job_category: p.job_category || '',
  decision_authority: p.decision_authority || '',
  has_direct_reports: p.has_direct_reports,
  kpis: p.kpis || '',
  min_education: p.min_education || '',
  field_of_study: p.field_of_study || '',
  certifications: p.certifications || '',
  competencies: parseList<Competency>(p.competencies),
  job_grade: p.job_grade || '',
  career_track: p.career_track || '',
  salary_min: p.salary_min?.toString() ?? '',
  salary_max: p.salary_max?.toString() ?? '',
  previous_profile: p.previous_profile || '',
  next_profile: p.next_profile || '',
  business_units: parseList<string>(p.business_units).join(', '),
  locations: parseList<string>(p.locations).join(', '),
  allow_inheritance: p.allow_inheritance,
  require_approval: p.require_approval,
  skills: p.skills.map((s) => ({ skill_id: s.skill_id, required_level: s.required_level, is_mandatory: s.is_mandatory })),
});

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';
const labelClass = 'block text-xs font-medium text-gray-700 mb-1';

const STATUS_STYLE: Record<string, string> = {
  Active: 'bg-green-50 text-green-700',
  Inactive: 'bg-gray-100 text-gray-600',
  Draft: 'bg-amber-50 text-amber-700',
};

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="py-5 border-t border-gray-100 first:border-t-0">
      <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
      {hint && <p className="text-xs text-gray-500 mb-3">{hint}</p>}
      <div className={hint ? '' : 'mt-3'}>{children}</div>
    </section>
  );
}

export default function JobProfilePage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [profiles, setProfiles] = useState<JobProfile[]>([]);
  const [skills, setSkills] = useState<SkillOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<{ editing?: JobProfile } | null>(null);
  const [form, setForm] = useState<FormState>(blankForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [skillToAdd, setSkillToAdd] = useState('');
  const [tab, setTab] = useState(0);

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

  useEffect(() => {
    if (org?.id) load(org.id);
  }, [org?.id]);

  const load = async (orgId: string) => {
    try {
      setLoading(true);
      const [p, s] = await Promise.all([apiClient.getJobProfiles(orgId), apiClient.getSkills(orgId)]);
      setProfiles(p.data);
      setSkills(s.data.filter((x: any) => x.status !== 'Inactive'));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load job profiles'));
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setForm(blankForm());
    setFormError('');
    setSkillToAdd('');
    setTab(0);
    setView({});
  };

  const openEdit = (p: JobProfile) => {
    setForm(toForm(p));
    setFormError('');
    setSkillToAdd('');
    setTab(0);
    setView({ editing: p });
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const skillById = (id: string) => skills.find((s) => s.id === id);

  const addSkill = () => {
    if (!skillToAdd) return;
    setForm((f) => ({ ...f, skills: [...f.skills, { skill_id: skillToAdd, required_level: 1, is_mandatory: true }] }));
    setSkillToAdd('');
  };

  const updateSkill = (i: number, patch: Partial<ProfileSkill>) =>
    setForm((f) => ({ ...f, skills: f.skills.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }));

  const removeSkill = (i: number) => setForm((f) => ({ ...f, skills: f.skills.filter((_, idx) => idx !== i) }));

  const fail = (msg: string, tabIndex: number) => {
    setFormError(msg);
    setTab(tabIndex);
  };

  const updateComp = (i: number, patch: Partial<Competency>) =>
    setForm((f) => ({ ...f, competencies: f.competencies.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) }));

  const save = async (status: string) => {
    if (!org) return;
    if (!form.profile_code.trim()) return fail('Job Profile Code is required', 0);
    if (!form.title.trim()) return fail('Job Title is required', 0);
    if (!form.summary.trim()) return fail('Job Description is required', 0);
    if (status !== 'Draft' && !form.responsibilities.trim()) return fail('Key Responsibilities are required', 1);
    const min = form.min_experience === '' ? undefined : Number(form.min_experience);
    const max = form.max_experience === '' ? undefined : Number(form.max_experience);
    if (min !== undefined && max !== undefined && max < min) {
      return fail('Maximum experience must not be less than minimum experience', 2);
    }
    const smin = form.salary_min === '' ? undefined : Number(form.salary_min);
    const smax = form.salary_max === '' ? undefined : Number(form.salary_max);
    if (smin !== undefined && smax !== undefined && smax < smin) {
      return fail('Maximum salary must not be less than minimum salary', 4);
    }
    const splitList = (v: string) => v.split(',').map((x) => x.trim()).filter(Boolean);

    const payload = {
      profile_code: form.profile_code.trim(),
      title: form.title.trim(),
      job_family: form.job_family,
      job_level: form.job_level,
      employment_type: form.employment_type,
      summary: form.summary.trim(),
      responsibilities: form.responsibilities,
      qualifications: form.qualifications,
      min_experience: min,
      max_experience: max,
      reports_to: form.reports_to,
      status,
      effective_from: form.effective_from || undefined,
      effective_to: form.effective_to || undefined,
      job_purpose: form.job_purpose,
      job_category: form.job_category,
      decision_authority: form.decision_authority,
      has_direct_reports: form.has_direct_reports,
      kpis: form.kpis,
      min_education: form.min_education,
      field_of_study: form.field_of_study,
      certifications: form.certifications,
      competencies: form.competencies.filter((c) => c.name.trim()),
      job_grade: form.job_grade,
      career_track: form.career_track,
      salary_min: smin,
      salary_max: smax,
      previous_profile: form.previous_profile,
      next_profile: form.next_profile,
      business_units: splitList(form.business_units),
      locations: splitList(form.locations),
      allow_inheritance: form.allow_inheritance,
      require_approval: form.require_approval,
      skills: form.skills,
    };

    // Only ask for confirmation when creating new, not when editing
    const executeUpdate = async () => {
      try {
        setSaving(true);
        console.log('[JobProfile] Saving job profile:', { isEditing: !!view?.editing, title: payload.title, orgId: org.id });

        if (view?.editing) {
          console.log('[JobProfile] Calling updateJobProfile API...');
          await apiClient.updateJobProfile(org.id, view.editing.id, payload);
          console.log('[JobProfile] updateJobProfile API succeeded');
          addToast(`Job profile "${payload.title}" updated successfully!`, 'success');
        } else {
          console.log('[JobProfile] Calling createJobProfile API...');
          await apiClient.createJobProfile(org.id, payload);
          console.log('[JobProfile] createJobProfile API succeeded');
          addToast(
            status === 'Draft' ? `Job profile "${payload.title}" saved as draft` : `Job profile "${payload.title}" created successfully!`,
            'success'
          );
        }
        setView(null);
        await load(org.id);
      } catch (err) {
        console.error('[JobProfile] Save failed:', err);
        const message = getErrorMessage(err, 'Failed to save job profile');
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
          title: 'Create Job Profile',
          message: `Are you sure you want to create job profile "${payload.title}"?`,
          confirmText: 'Create',
          isDangerous: false,
        },
        executeUpdate
      );
    }
  };

  const handleDelete = (p: JobProfile) => {
    confirm(
      {
        title: 'Delete Job Profile',
        message: `Are you sure you want to delete "${p.title}"? This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteJobProfile(org!.id, p.id);
          addToast('Job profile deleted successfully!', 'success');
          await load(org!.id);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete job profile'), 'error');
        }
      }
    );
  };

  if (view) {
    const editing = view.editing;
    const available = skills.filter((s) => !form.skills.some((fs) => fs.skill_id === s.id));
    const last = tab === TABS.length - 1;

    return (
      <div className="p-6 min-h-full">
        <div className="w-full min-h-[calc(100vh-14rem)] flex flex-col bg-white rounded-2xl border border-gray-200 shadow-sm px-8 py-6">
          <div className="flex items-start justify-between pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{editing ? 'Edit Job Profile' : 'Create Job Profile'}</h2>
              <p className="text-xs text-gray-500">
                Organization Setup / Job Architecture / Job Profiles / {editing ? editing.title : 'Create'}
              </p>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
              {editing ? 'Editing' : 'New'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 py-4 border-b border-gray-100">
            {TABS.map((t, i) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(i)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  i === tab ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {formError && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>
          )}

          {tab === 0 && (
            <Section title="1. Basic Information">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Job Profile Code *</label>
                  <input className={inputClass} value={form.profile_code} onChange={(e) => set('profile_code', e.target.value)} placeholder="e.g. JP-ENG-001" />
                </div>
                <div>
                  <label className={labelClass}>Job Title *</label>
                  <input className={inputClass} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Software Engineer" />
                </div>
                <div>
                  <label className={labelClass}>Job Family</label>
                  <input className={inputClass} value={form.job_family} onChange={(e) => set('job_family', e.target.value)} placeholder="e.g. Engineering" />
                </div>
                <div>
                  <label className={labelClass}>Job Level</label>
                  <select className={inputClass} value={form.job_level} onChange={(e) => set('job_level', e.target.value)}>
                    <option value="">Select level</option>
                    {JOB_LEVELS.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <label className={labelClass}>Job Description *</label>
                <textarea rows={3} className={inputClass} value={form.summary} onChange={(e) => set('summary', e.target.value)} placeholder="Describe the role." />
              </div>
              <div className="mt-4">
                <label className={labelClass}>Job Purpose</label>
                <textarea rows={3} className={inputClass} value={form.job_purpose} onChange={(e) => set('job_purpose', e.target.value)} placeholder="Why does this role exist?" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className={labelClass}>Employment Type</label>
                  <SelectWithAdd
                    storageKey="job-profile-options:employment_type"
                    defaults={EMPLOYMENT_TYPES}
                    value={form.employment_type}
                    onChange={(v) => set('employment_type', v)}
                    placeholder="Select type"
                    noun="employment type"
                    inputClass={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Job Category</label>
                  <SelectWithAdd
                    storageKey="job-profile-options:job_category"
                    defaults={JOB_CATEGORIES}
                    value={form.job_category}
                    onChange={(v) => set('job_category', v)}
                    placeholder="Select category"
                    noun="job category"
                    inputClass={inputClass}
                  />
                </div>
              </div>
            </Section>
          )}

          {tab === 1 && (
            <Section title="2. Roles & Responsibilities">
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Key Responsibilities *</label>
                  <textarea rows={5} className={inputClass} value={form.responsibilities} onChange={(e) => set('responsibilities', e.target.value)} placeholder={'Enter responsibilities, one per line:\nDevelop software applications\nPerform code reviews'} />
                </div>
                <div>
                  <label className={labelClass}>Decision-Making Authority</label>
                  <textarea rows={3} className={inputClass} value={form.decision_authority} onChange={(e) => set('decision_authority', e.target.value)} placeholder="Describe decisions the employee can make independently..." />
                </div>
                <div>
                  <label className={labelClass}>Reporting Relationship</label>
                  <input className={inputClass} value={form.reports_to} onChange={(e) => set('reports_to', e.target.value)} placeholder="Reports to job profile, e.g. Engineering Manager" />
                </div>
                <div>
                  <label className={labelClass}>Supervisory Responsibility</label>
                  <div className="space-y-2 mt-1">
                    {[
                      { v: false, l: 'No direct reports' },
                      { v: true, l: 'Manages employees' },
                    ].map((o) => (
                      <label key={o.l} className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                        <input type="radio" name="supervisory" checked={form.has_direct_reports === o.v} onChange={() => set('has_direct_reports', o.v)} className="accent-gray-900" />
                        {o.l}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Key Performance Indicators (KPIs)</label>
                  <textarea rows={3} className={inputClass} value={form.kpis} onChange={(e) => set('kpis', e.target.value)} placeholder="e.g. Code quality, delivery timelines, defect rate..." />
                </div>
              </div>
            </Section>
          )}

          {tab === 2 && (
            <Section title="3. Qualifications & Experience">
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Minimum Education</label>
                  <select className={inputClass} value={form.min_education} onChange={(e) => set('min_education', e.target.value)}>
                    <option value="">Select education</option>
                    {EDUCATION.map((e) => (
                      <option key={e}>{e}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Minimum Experience (Years)</label>
                    <input type="number" min={0} className={inputClass} value={form.min_experience} onChange={(e) => set('min_experience', e.target.value)} placeholder="e.g. 2" />
                  </div>
                  <div>
                    <label className={labelClass}>Maximum Experience (Years)</label>
                    <input type="number" min={0} className={inputClass} value={form.max_experience} onChange={(e) => set('max_experience', e.target.value)} placeholder="e.g. 5" />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Preferred Field of Study</label>
                  <input className={inputClass} value={form.field_of_study} onChange={(e) => set('field_of_study', e.target.value)} placeholder="e.g. Computer Science, IT" />
                </div>
                <div>
                  <label className={labelClass}>Required Certifications</label>
                  <input className={inputClass} value={form.certifications} onChange={(e) => set('certifications', e.target.value)} placeholder="e.g. AWS, Azure, PMP" />
                </div>
                <div>
                  <label className={labelClass}>Additional Requirements</label>
                  <textarea rows={3} className={inputClass} value={form.qualifications} onChange={(e) => set('qualifications', e.target.value)} placeholder="Additional qualifications or requirements..." />
                </div>
              </div>
            </Section>
          )}

          {tab === 3 && (
            <Section title="4. Required Skills & Competencies" hint="Attach skills from your central Skills Library. Avoid creating duplicate skills here.">
              <div className="border border-gray-200 rounded-xl p-3 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="text-sm font-semibold text-gray-900">Required Skills</h5>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{form.skills.length} skills</span>
                </div>
                <div className="divide-y divide-gray-100">
                  {form.skills.map((fs, i) => {
                    const sk = skillById(fs.skill_id) || editing?.skills.find((s) => s.skill_id === fs.skill_id)?.skill;
                    const full = skillById(fs.skill_id);
                    const scale = full?.proficiency_scale ?? 5;
                    return (
                      <div key={fs.skill_id} className="flex flex-wrap items-center gap-3 py-2">
                        <div className="flex-1 min-w-[140px]">
                          <p className="text-sm font-medium text-gray-900">{sk?.name || 'Unknown skill'}</p>
                          <p className="text-xs text-gray-500">Required proficiency: {fs.required_level}/{scale}</p>
                        </div>
                        <select className={`${inputClass} !w-44`} value={fs.required_level} onChange={(e) => updateSkill(i, { required_level: Number(e.target.value) })} aria-label="Required level">
                          {Array.from({ length: scale }, (_, n) => n + 1).map((n) => (
                            <option key={n} value={n}>
                              {n} – {full?.proficiency_levels[n - 1]?.name || `Level ${n}`}
                            </option>
                          ))}
                        </select>
                        <select className={`${inputClass} !w-32`} value={fs.is_mandatory ? 'm' : 'p'} onChange={(e) => updateSkill(i, { is_mandatory: e.target.value === 'm' })} aria-label="Mandatory or preferred">
                          <option value="m">Mandatory</option>
                          <option value="p">Preferred</option>
                        </select>
                        <button type="button" onClick={() => removeSkill(i)} className="w-7 h-7 rounded hover:bg-red-50 text-gray-500 hover:text-red-600" title="Remove skill">
                          🗑
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-2 mt-2">
                  <select className={inputClass} value={skillToAdd} onChange={(e) => setSkillToAdd(e.target.value)}>
                    <option value="">{skills.length === 0 ? 'No skills in the library yet' : '+ Add Skill from Library'}</option>
                    {available.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={addSkill} disabled={!skillToAdd} className="px-4 py-2 border border-gray-300 text-gray-800 text-sm font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50">
                    Add
                  </button>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl p-3">
                <h5 className="text-sm font-semibold text-gray-900 mb-2">Competencies</h5>
                <div className="divide-y divide-gray-100">
                  {form.competencies.map((c, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-3 py-2">
                      <input className={`${inputClass} flex-1 min-w-[140px]`} value={c.name} onChange={(e) => updateComp(i, { name: e.target.value })} placeholder="e.g. Problem Solving" />
                      <select className={`${inputClass} !w-36`} value={c.level} onChange={(e) => updateComp(i, { level: e.target.value })} aria-label="Required level">
                        {COMP_LEVELS.map((l) => (
                          <option key={l}>{l}</option>
                        ))}
                      </select>
                      <select className={`${inputClass} !w-32`} value={c.required ? 'r' : 'p'} onChange={(e) => updateComp(i, { required: e.target.value === 'r' })} aria-label="Required or preferred">
                        <option value="r">Required</option>
                        <option value="p">Preferred</option>
                      </select>
                      <button type="button" onClick={() => setForm((f) => ({ ...f, competencies: f.competencies.filter((_, idx) => idx !== i) }))} className="w-7 h-7 rounded hover:bg-red-50 text-gray-500 hover:text-red-600" title="Remove competency">
                        🗑
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, competencies: [...f.competencies, { name: '', level: 'Intermediate', required: true }] }))}
                  className="w-full mt-2 px-4 py-2 border border-gray-300 text-gray-800 text-sm rounded-full hover:bg-gray-50"
                >
                  + Add Competency
                </button>
              </div>
            </Section>
          )}

          {tab === 4 && (
            <Section title="5. Career & Grade Configuration">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Job Grade</label>
                  <input className={inputClass} value={form.job_grade} onChange={(e) => set('job_grade', e.target.value)} placeholder="e.g. Grade 5" />
                </div>
                <div>
                  <label className={labelClass}>Career Track</label>
                  <select className={inputClass} value={form.career_track} onChange={(e) => set('career_track', e.target.value)}>
                    <option value="">Select track</option>
                    {CAREER_TRACKS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Salary Range Minimum</label>
                  <input type="number" min={0} className={inputClass} value={form.salary_min} onChange={(e) => set('salary_min', e.target.value)} placeholder="NPR amount" />
                </div>
                <div>
                  <label className={labelClass}>Salary Range Maximum</label>
                  <input type="number" min={0} className={inputClass} value={form.salary_max} onChange={(e) => set('salary_max', e.target.value)} placeholder="NPR amount" />
                </div>
              </div>
              <h5 className="text-sm font-semibold text-gray-900 mt-6 mb-2">Career Progression</h5>
              <div className="border border-gray-200 rounded-xl p-3 space-y-3">
                <div>
                  <label className={labelClass}>Previous career level</label>
                  <input className={inputClass} value={form.previous_profile} onChange={(e) => set('previous_profile', e.target.value)} placeholder="e.g. Junior Software Engineer" />
                </div>
                <div className="rounded-lg bg-emerald-50 px-3 py-2">
                  <p className="text-sm font-medium text-gray-900">{form.title || 'This job profile'}</p>
                  <p className="text-xs text-gray-500">Current job profile</p>
                </div>
                <div>
                  <label className={labelClass}>Next career progression</label>
                  <input className={inputClass} value={form.next_profile} onChange={(e) => set('next_profile', e.target.value)} placeholder="e.g. Senior Software Engineer" />
                </div>
              </div>
            </Section>
          )}

          {tab === 5 && (
            <Section title="6. Settings & Organizational Applicability">
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Applicable Business Units</label>
                  <input className={inputClass} value={form.business_units} onChange={(e) => set('business_units', e.target.value)} placeholder="Comma-separated, e.g. Technology, Operations" />
                </div>
                <div>
                  <label className={labelClass}>Applicable Locations</label>
                  <input className={inputClass} value={form.locations} onChange={(e) => set('locations', e.target.value)} placeholder="Comma-separated, e.g. Kathmandu, Pokhara" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Effective From</label>
                    <DatePicker value={form.effective_from} onChange={(v) => set('effective_from', v)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Effective To</label>
                    <DatePicker value={form.effective_to} onChange={(v) => set('effective_to', v)} className={inputClass} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Profile Status</label>
                  <div className="flex gap-5 mt-1">
                    {['Active', 'Inactive', 'Draft'].map((st) => (
                      <label key={st} className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                        <input type="radio" name="status" checked={form.status === st} onChange={() => set('status', st)} className="accent-gray-900" />
                        {st}
                      </label>
                    ))}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                  <input type="checkbox" checked={form.allow_inheritance} onChange={(e) => set('allow_inheritance', e.target.checked)} className="w-4 h-4 accent-gray-900" />
                  Allow positions to inherit this profile's skills and competencies
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                  <input type="checkbox" checked={form.require_approval} onChange={(e) => set('require_approval', e.target.checked)} className="w-4 h-4 accent-gray-900" />
                  Require approval before changes become effective
                </label>
              </div>
            </Section>
          )}

          <div className="flex-1" />
          <div className="flex items-center justify-between pt-4 mt-6 border-t border-gray-100">
            <div className="flex gap-2">
              <button onClick={() => (tab === 0 ? setView(null) : setTab(tab - 1))} className="px-4 py-2 border border-gray-300 text-gray-800 text-sm font-medium rounded-full hover:bg-gray-50">
                {tab === 0 ? 'Cancel' : 'Previous'}
              </button>
              {!editing && (
                <button onClick={() => save('Draft')} disabled={saving} className="px-4 py-2 border border-gray-300 text-gray-800 text-sm font-medium rounded-full hover:bg-gray-50 disabled:opacity-50">
                  Save as Draft
                </button>
              )}
            </div>
            {last ? (
              <button onClick={() => save(form.status)} disabled={saving} className="px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-full hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2">
                {saving ? (
                  <>
                    <InlineLoadingSpinner /> Saving...
                  </>
                ) : editing ? (
                  'Save Changes'
                ) : (
                  'Review Profile'
                )}
              </button>
            ) : (
              <button onClick={() => setTab(tab + 1)} className="px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-full hover:bg-indigo-700">
                Next
              </button>
            )}
          </div>
        </div>

        <ToastContainer toasts={toasts} onClose={removeToast} />
        <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900">💼 Job Profile</h2>
            <p className="text-sm text-gray-500">Job profiles{org ? ` for ${org.name}` : ''}</p>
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
              <th className="px-6 py-3">Job Title</th>
              <th className="px-6 py-3">Family</th>
              <th className="px-6 py-3">Level</th>
              <th className="px-6 py-3">Skills</th>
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
            ) : profiles.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                  No job profiles yet. Click "Create New" to add one.
                </td>
              </tr>
            ) : (
              profiles.map((p) => (
                <tr key={p.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 text-gray-700">{p.code}</td>
                  <td className="px-6 py-3">
                    <button onClick={() => openEdit(p)} className="text-indigo-600 hover:underline">
                      {p.title}
                    </button>
                  </td>
                  <td className="px-6 py-3 text-gray-700">{p.job_family || '—'}</td>
                  <td className="px-6 py-3 text-gray-700">{p.job_level || '—'}</td>
                  <td className="px-6 py-3 text-gray-700">{p.skills.length}</td>
                  <td className="px-6 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[p.status] || STATUS_STYLE.Inactive}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
                    <button
                      onClick={() => openEdit(p)}
                      className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition"
                      title="Edit job profile"
                      aria-label="Edit job profile"
                    >
                      ✎
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="p-2 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-lg transition"
                      title="Delete job profile"
                      aria-label="Delete job profile"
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
          {profiles.length} {profiles.length === 1 ? 'job profile' : 'job profiles'}
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
