'use client';

import DefaultAvatar from '@/components/DefaultAvatar';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import DatePicker from '@/components/DatePicker';
import { useStepIcons } from '@/lib/stepIcons';
import QuickAddForm from './new/quick-form';
import { ToastContainer, setFlashToast, useToast } from '@/components/Toast';
import { CatalogCategory, CatalogField, COLUMN_FOR, sectionRows, allFields, isMandatory } from './new/form-fields';
import { FieldIcon, hasFieldIcon } from './new/field-icons';
import RecordSection, { Entry, OLD_KEYS, PERSONAL_KEYS, RECORD_KEYS, RecordKey, SECTION_KEYS, currentPayFields, readRecords } from './new/record-sections';

type Values = Record<string, string>;
type Row = Record<string, any>;
type Option = { value: string; label: string };

interface Field {
  name: string;
  label: string;
  type: 'text' | 'email' | 'number' | 'date' | 'select' | 'area' | 'check' | 'file';
  required?: boolean;
  options?: Option[];
}
interface Group {
  title?: string;
  fields: Field[];
}
interface Step {
  title: string;
  hint: string;
  groups: Group[];
  documents?: boolean;
}

const DRAFT_KEY = 'employee-draft';
const DOCUMENTS = [
  ['Citizenship Certificate', 'Required as per policy'],
  ['Passport Size Photograph', 'Recommended'],
  ['Appointment Letter', 'Required'],
  ['Signed Employment Contract', 'As applicable'],
  ['Academic Certificates', 'As applicable'],
  ['Previous Experience Letter', 'Optional'],
  ['PAN Certificate', 'For payroll'],
  ['Bank Account Proof', 'For salary payment'],
];

const INITIAL: Values = {
  access: 'none',
  system_role: 'Employee',
  employment_status: 'ACTIVE',
  perm_view_info: 'yes',
  perm_leave: 'yes',
  perm_payslips: 'yes',
  perm_contact: 'yes',
  perm_attendance: 'yes',
  send_invitation: 'yes',
  require_password_setup: 'yes',
};

const same = (list: string[]): Option[] => list.map((x) => ({ value: x, label: x }));
const named = (rows: Row[]): Option[] => rows.map((r) => ({ value: r.id, label: r.name }));
const person = (e: Row): Option => ({ value: e.id, label: `${e.first_name} ${e.last_name} (${e.employee_id})` });
/** ACTIVE -> Active, ON_LEAVE -> On leave. */
const optionLabel = (o: string) => (o === o.toUpperCase() ? o.charAt(0) + o.slice(1).toLowerCase().replace(/_/g, ' ') : o);

// Current address is kept the same as the permanent address; the form does not ask for it twice.
const MIRROR: [string, string][] = [
  ['permanent_address', 'current_address'],
  ['permanent_city', 'current_city'],
  ['permanent_state', 'current_state'],
  ['permanent_postal', 'current_postal'],
  ['permanent_country', 'current_country'],
];

// Fixed sections: access is not part of the catalog.
const ACCESS_GROUPS: Group[] = [
  {
    fields: [
      { name: 'access', label: 'Self-Service Access', type: 'select', options: [{ value: 'allow', label: 'Allow access' }, { value: 'none', label: 'No access' }] },
      { name: 'login_email', label: 'Login Email', type: 'email', required: true },
      { name: 'username', label: 'Username', type: 'text' },
      { name: 'system_role', label: 'System Role', type: 'select', required: true, options: same(['Employee', 'Manager', 'HR', 'Payroll', 'Admin']) },
      { name: 'access_scope', label: 'Access Scope', type: 'select', options: same(['Self only', 'Team', 'Department', 'Company']) },
    ],
  },
  {
    title: 'Employee Self-Service Permissions',
    fields: [
      { name: 'perm_view_info', label: 'View personal information', type: 'check' },
      { name: 'perm_leave', label: 'Apply for leave', type: 'check' },
      { name: 'perm_payslips', label: 'View payslips', type: 'check' },
      { name: 'perm_contact', label: 'Update contact information', type: 'check' },
      { name: 'perm_attendance', label: 'View attendance', type: 'check' },
    ],
  },
  {
    title: 'Account Activation',
    fields: [
      { name: 'send_invitation', label: 'Send account invitation after employee creation', type: 'check' },
      { name: 'require_password_setup', label: 'Require password setup on first login', type: 'check' },
    ],
  },
];
const ACCESS_KEYS = ACCESS_GROUPS.flatMap((g) => g.fields.map((f) => f.name));

/** Form values for an employee already saved. */
function fromEmployee(e: Row): Values {
  const next: Values = { ...INITIAL };
  let details: Row = {};
  try {
    details = e.details ? JSON.parse(e.details) : {};
  } catch {
    details = {};
  }
  Object.entries(details).forEach(([k, val]) => {
    if (val !== null && val !== undefined && val !== '') next[k] = typeof val === 'object' ? JSON.stringify(val) : String(val);
  });
  if (details.work_extension) next.work_phone_ext = String(details.work_extension);
  Object.entries(COLUMN_FOR).forEach(([key, column]) => {
    const val = e[column];
    if (val === null || val === undefined || val === '') return;
    next[key] = typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val) ? val.slice(0, 10) : String(val);
  });
  return next;
}

const toField = (f: CatalogField): Field => ({
  name: f.key,
  label: f.label,
  type: f.field_type,
  required: isMandatory(f),
  options: f.options.map((o) => ({ value: o, label: optionLabel(o) })),
});

const inputClass = 'w-full px-4 py-2 border border-gray-200 rounded-2xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';

/** Resizes the chosen image to a small square so it can be stored with the employee record. */
function toThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const side = Math.min(img.width, img.height);
      canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Could not read the image'));
    img.src = URL.createObjectURL(file);
  });
}

export default function EmployeeForm({ editId }: { editId?: string }) {
  const router = useRouter();
  const isEdit = !!editId;
  const selected = useSelectedCompanyId();
  const stepIcon = useStepIcons();
  const [v, setV] = useState<Values>(INITIAL);
  const [step, setStep] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState('');
  const [files, setFiles] = useState<Record<string, File>>({});
  const [created, setCreated] = useState<{ failed: string[] } | null>(null);
  const [mode, setMode] = useState<'full' | 'quick'>(editId ? 'full' : 'quick');
  const [orgs, setOrgs] = useState<Row[]>([]);
  const [employees, setEmployees] = useState<Row[]>([]);
  const [data, setData] = useState<Record<string, Row[]>>({});
  const [catalog, setCatalog] = useState<CatalogCategory[]>([]);
  const { toasts, addToast, removeToast } = useToast();
  const [draftId, setDraftId] = useState('');
  // Edit mode: the saved details, kept so that saving does not drop values this form has no field for.
  const [savedDetails, setSavedDetails] = useState<Row | null>(null);

  const company = orgs.flatMap((o) => (o.companies || []).map((c: Row) => ({ ...c, organization_id: o.id }))) as Row[];
  const chosen = company.find((c) => c.id === v.company_id);
  // The full record shows every catalog field. The on-form selection only applies to the quick form.
  const shownKeys = useMemo(() => new Set(allFields(catalog).map((f) => f.key)), [catalog]);

  useEffect(() => {
    const draft = isEdit ? null : sessionStorage.getItem(DRAFT_KEY);
    if (draft) setV({ ...INITIAL, ...JSON.parse(draft) });
    apiClient.getOrganizations().then((r) => setOrgs(r.data)).catch((e) => setError(getErrorMessage(e, 'Failed to load companies')));
    apiClient.getEmployees().then((r) => setEmployees(r.data)).catch(() => setEmployees([]));
    apiClient.getAddEmployeeFormCatalog().then((r) => setCatalog(r.data)).catch(() => setError('Failed to load the form fields'));
    if (!isEdit)
      apiClient
        .getNextEmployeeId()
        .then((r) => setV((old) => (old.employee_id ? old : { ...old, employee_id: r.data.employee_id })))
        .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Opened from the Drafts tab: load the saved draft and finish it on the full record.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('draft');
    if (!id) return;
    setMode('full');
    apiClient
      .getEmployeeDraft(id)
      .then((r) => {
        const { profile_photo_url, ...values } = r.data.data as Row;
        setV({ ...INITIAL, ...values });
        setPhoto(profile_photo_url || '');
        setDraftId(id);
      })
      .catch((e) => setError(getErrorMessage(e, 'Failed to open the draft')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keeps the form as a draft. Drafts skip the required-field checks, so they can be finished later.
  const saveDraft = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = { ...v, ...(photo ? { profile_photo_url: photo } : {}) };
      const res = draftId ? await apiClient.updateEmployeeDraft(draftId, payload) : await apiClient.createEmployeeDraft(payload);
      setDraftId(res.data.id);
      return true;
    } catch (e) {
      setError(getErrorMessage(e, 'Failed to save the draft'));
      return false;
    } finally {
      setSaving(false);
    }
  };
  const draftAndStay = async () => {
    if (await saveDraft()) addToast('Draft saved', 'success');
  };
  const draftAndLeave = async () => {
    if (await saveDraft()) {
      setFlashToast('Draft saved');
      router.push('/hr/people/employees?tab=drafts');
    }
  };

  // Edit mode: fill the form from the saved employee.
  useEffect(() => {
    if (!editId) return;
    apiClient
      .getEmployee(editId)
      .then((r) => {
        setV(fromEmployee(r.data));
        try {
          setSavedDetails(r.data.details ? JSON.parse(r.data.details) : {});
        } catch {
          setSavedDetails({});
        }
        setPhoto(r.data.profile_photo_url || '');
      })
      .catch((e) => setError(getErrorMessage(e, 'Failed to load the employee')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  // Default to the company picked in the top bar.
  useEffect(() => {
    if (selected !== ALL_COMPANIES && !selected.startsWith(ORG_PREFIX)) {
      setV((old) => (old.company_id ? old : { ...old, company_id: selected }));
    }
  }, [selected]);

  // Divisions, departments, locations and job profiles this company may use: its own and its parents'.
  useEffect(() => {
    if (!chosen) return setData({});
    const orgId = chosen.organization_id;
    const owners = new Set<string>();
    for (let c: Row | undefined = chosen; c && !owners.has(c.id); c = company.find((x) => x.id === c!.parent_company_id)) owners.add(c.id);

    const load = (p: Promise<{ data: Row[] }>) => p.then((r) => r.data).catch(() => [] as Row[]);
    Promise.all([load(apiClient.getDivisions(orgId)), load(apiClient.getOrgDepartments(orgId)), load(apiClient.getLocations(orgId)), load(apiClient.getJobProfiles(orgId))]).then(
      ([divisions, departments, locations, profiles]) =>
        setData({
          divisions: divisions.filter((x) => owners.has(x.company_id)),
          departments: departments.filter((x) => owners.has(x.company_id)),
          locations: locations.filter((x) => owners.has(x.company_id)),
          profiles,
        })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen?.id]);

  // Changing the company clears the choices that depend on it.
  const set = (name: string, value: string) => {
    setV((old) => {
      const next = { ...old, [name]: value };
      if (name === 'company_id') {
        delete next.department_id;
        delete next.division_id;
        delete next.location;
      }
      return next;
    });
  };

  const d = (key: string) => data[key] || [];
  const divisions = d('divisions');
  const departments = d('departments');
  const locations = d('locations');
  const profiles = d('profiles').filter((p) => p.status !== 'Inactive');
  const topDepartments = departments.filter((x) => !x.parent_id);
  const managers = useMemo(() => employees.map(person), [employees]);

  // Options that come from the company's own data, not from the catalog.
  const dynamic: Record<string, Option[]> = {
    company_id: named(company),
    department_id: named(topDepartments),
    division_id: named(divisions),
    location: locations.map((l) => ({ value: l.name, label: l.name })),
    reports_to_id: managers,
  };
  const withOptions = (f: Field): Field => {
    if (f.name === 'job_title' && profiles.length) {
      return { ...f, type: 'select', options: profiles.map((p) => ({ value: p.title, label: p.title })) };
    }
    if (f.name === 'reports_to_id') return { ...f, options: dynamic.reports_to_id, required: managers.length > 0 };
    if (dynamic[f.name]) return { ...f, options: dynamic[f.name] };
    return f;
  };

  // One step per catalog category; each subcategory is a group. Only fields on the form are shown.
  const steps: Step[] = [
    ...catalog
      .map((c) => ({
        title: c.name,
        hint: '',
        groups: c.subcategories
          .map((s) => ({
            title: s.name,
            fields: s.fields.filter((f) => shownKeys.has(f.key)).map((f) => withOptions(toField(f))),
          }))
          .filter((g) => g.fields.length),
      }))
      .filter((s) => s.groups.length),
    {
      title: 'Documents',
      hint: 'PDF, JPG or PNG, up to 5 MB each. Files are uploaded when the employee is created.',
      groups: [],
      documents: true,
    },
    {
      title: 'System Access',
      hint: "Record the employee's intended account and permissions. No login account or invitation is created yet.",
      groups: ACCESS_GROUPS,
    },
  ];

  const fieldsOf = (s: Step) => s.groups.flatMap((g) => g.fields);

  const problem = (s: Step) => {
    for (const f of fieldsOf(s).filter((x) => !OLD_KEYS.includes(x.name))) {
      const value = (v[f.name] || '').trim();
      if (f.required && !value) return `${f.label} is required`;
      if (f.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `${f.label} is not a valid email`;
    }
    return '';
  };

  const go = (i: number) => {
    setError('');
    setReviewing(false);
    setStep(i);
    window.scrollTo({ top: 0 });
  };

  const next = () => {
    const message = problem(steps[step]);
    if (message) return setError(message);
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(v));
    if (step < steps.length - 1) return go(step + 1);
    const bad = steps.findIndex((s) => problem(s));
    if (bad >= 0) {
      go(bad);
      return setError(problem(steps[bad]));
    }
    setError('');
    setReviewing(true);
  };

  const saveEdit = () => {
    const bad = steps.find((s) => problem(s));
    if (bad) {
      setError(problem(bad));
      window.scrollTo({ top: 0 });
      return;
    }
    create();
  };

  const create = async () => {
    setSaving(true);
    setError('');
    try {
      const payload: Row = {};
      const details: Row = {};
      // Catalog fields on the form: columns where there is one, otherwise details.
      for (const f of allFields(catalog).filter((x) => shownKeys.has(x.key) && x.field_type !== 'file')) {
        const value = (v[f.key] || '').trim();
        const column = COLUMN_FOR[f.key];
        if (column) {
          if (value) payload[column] = value;
          else if (isEdit && !f.required) payload[column] = null;
        } else if (value) {
          details[f.key === 'work_phone_ext' ? 'work_extension' : f.key] = value;
        }
      }
      // Access fields are kept in details, as before.
      for (const k of ACCESS_KEYS) {
        if (v[k] && !(k === 'system_role' && v.access !== 'allow')) details[k] = v[k];
      }
      // Keep saved values that are not on this form; a field that is on it and was cleared stays cleared.
      const kept: Row = { ...(savedDetails || {}) };
      for (const f of allFields(catalog).filter((x) => shownKeys.has(x.key) && x.field_type !== 'file')) {
        delete kept[f.key === 'work_phone_ext' ? 'work_extension' : f.key];
      }
      for (const k of ACCESS_KEYS) delete kept[k];
      // Education, visa and licence lists.
      const records = readRecords(v);
      // The lists replace the old plain fields.
      for (const k of OLD_KEYS) {
        delete details[k];
        delete kept[k];
      }
      for (const k of RECORD_KEYS) {
        delete kept[k];
        const rows = records[k].filter((row) => Object.values(row).some((x) => x.trim()));
        if (rows.length) details[k] = rows;
      }
      Object.assign(details, currentPayFields(records.compensation));
      MIRROR.forEach(([from, to]) => {
        if (payload[from]) payload[to] = payload[from];
      });

      const body = {
        ...payload,
        // The form has no employment type; new employees start as permanent. Edits keep the saved value.
        ...(isEdit ? {} : { employment_type: 'PERMANENT' }),
        email: payload.office_email || payload.personal_email || v.login_email,
        ...(photo ? { profile_photo_url: photo } : {}),
        details: { ...kept, ...details },
      };
      const res = isEdit ? await apiClient.updateEmployee(editId!, body) : await apiClient.createEmployee(body);
      const employeeId = isEdit ? editId! : res.data.id;
      if (draftId) await apiClient.deleteEmployeeDraft(draftId).catch(() => {});
      if (!isEdit) sessionStorage.removeItem(DRAFT_KEY);

      const failed: string[] = [];
      for (const [type, file] of Object.entries(files)) {
        await apiClient.uploadEmployeeDocument(employeeId, type, file).catch(() => failed.push(type));
      }
      if (failed.length) setCreated({ failed });
      else {
        setFlashToast(isEdit ? 'Employee updated successfully' : 'Employee created successfully');
        router.push('/hr/people/employees');
      }
    } catch (e) {
      setError(getErrorMessage(e, isEdit ? 'Failed to save employee' : 'Failed to create employee'));
    } finally {
      setSaving(false);
    }
  };

  const display = (f: Field) => {
    const value = v[f.name];
    if (f.type === 'check') return value === 'yes' ? 'Yes' : 'No';
    if (!value) return '';
    return f.options?.find((o) => o.value === value)?.label || value;
  };

  const pickFile = (name: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setError(`${name} is larger than 5 MB`);
    setError('');
    setFiles((old) => ({ ...old, [name]: file }));
  };

  const control = (f: Field) => {
    const value = v[f.name] || '';
    switch (f.type) {
      case 'date':
        return <DatePicker value={value} onChange={(x) => set(f.name, x)} className={inputClass} />;
      case 'select':
        return (
          <select value={value} onChange={(e) => set(f.name, e.target.value)} className={inputClass}>
            <option value="">Select</option>
            {f.options!.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        );
      case 'area':
        return <textarea rows={2} value={value} onChange={(e) => set(f.name, e.target.value)} className={inputClass} />;
      default:
        return (
          <input
            type={f.type}
            min={f.type === 'number' ? 0 : undefined}
            value={value}
            onChange={(e) => set(f.name, e.target.value)}
            disabled={isEdit && f.name === 'employee_id'}
            className={inputClass}
          />
        );
    }
  };

  const recordCard = (only: RecordKey, extra?: React.ReactNode) => (
    <RecordSection inForm canEdit person={{ name: [v.first_name, v.last_name].filter(Boolean).join(' '), title: v.job_title, photo }} only={only} records={readRecords(v)} onSave={(key: RecordKey, rows: Entry[]) => set(key, JSON.stringify(rows))} extra={extra} />
  );

  const current = steps[step];
  const percent = Math.round(((step + 1) / steps.length) * 100);

  if (created) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h1 className="text-lg font-semibold text-gray-900">Employee created</h1>
          <p className="text-sm text-red-700 mt-2">These documents could not be uploaded: {created.failed.join(', ')}.</p>
          <Link href="/hr/people/employees" className="inline-block mt-4 px-5 py-2 bg-indigo-600 text-white rounded-full text-sm font-semibold">
            Back to employees
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="flex items-center justify-between gap-3 mt-3">
        {isEdit ? (
          <span />
        ) : (
          <div className="flex gap-2">
            {([['quick', 'Quick temporary user'], ['full', 'Full employee record']] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setMode(key)}
                className={`px-4 py-2 rounded-full text-sm font-semibold border ${
                  mode === key ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <Link href="/hr/people/employees" className="px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
          ← Back to People
        </Link>
      </div>

      {mode === 'quick' ? (
        <QuickAddForm companies={company as any} editId={editId} />
      ) : (
        <div className="mt-3 bg-white border border-gray-200 rounded-2xl pt-5 px-5 pb-0">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-lg font-semibold text-gray-900">{isEdit ? 'Edit Employee' : 'Add Employee'}</h1>
              <p className="text-xs text-gray-500">{isEdit ? 'Edit employee record' : 'New employee record'}</p>
            </div>
            {!isEdit && <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">Draft</span>}
          </div>
          {!isEdit && (
            <>
              <div className="flex justify-between text-xs text-gray-600 mt-3">
                <span>
                  Step {step + 1} of {steps.length}
                </span>
                <span>{percent}%</span>
              </div>
              <div className="h-1 bg-gray-100 rounded-full mt-1">
                <div className="h-1 bg-indigo-600 rounded-full transition-all" style={{ width: `${percent}%` }} />
              </div>

              <p className="text-[11px] font-semibold text-gray-500 uppercase mt-4 mb-1">Employee Setup</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {steps.map((s, i) => (
                  <button
                    key={s.title}
                    onClick={() => go(i)}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-left border ${
                      i === step ? 'border-indigo-600 bg-indigo-50 font-semibold' : 'border-transparent bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white text-indigo-700 flex items-center justify-center">{i + 1}</span>
                    <span aria-hidden className="text-base leading-none empty:hidden">{stepIcon(s.title)}</span>
                    {s.title}
                  </button>
                ))}
              </div>
            </>
          )}

          {error && <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

          {reviewing ? (
            <div className="mt-4 border-t border-gray-100 pt-4 space-y-4">
              <h2 className="text-base font-semibold text-gray-900">Review Employee</h2>
              {steps.map((s, i) => {
                const rows: [string, string][] = s.documents
                  ? Object.entries(files).map(([type, file]) => [type, file.name])
                  : fieldsOf(s)
                      .filter((f) => !OLD_KEYS.includes(f.name))
                      .map((f) => [f.label, display(f)]);
                return (
                  <div key={s.title}>
                    <div className="flex justify-between">
                      <h3 className="text-sm font-semibold text-gray-800">
                        <span aria-hidden className="mr-2 empty:hidden">{stepIcon(s.title)}</span>
                        {s.title}
                      </h3>
                      <button onClick={() => go(i)} className="text-xs text-indigo-700 hover:underline">
                        Edit
                      </button>
                    </div>
                    <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2 mt-1">
                      {rows
                        .filter(([, value]) => value)
                        .map(([label, value]) => (
                          <div key={label} className="text-xs">
                            <dt className="text-gray-400">{label}</dt>
                            <dd className="text-gray-800 break-words">{value}</dd>
                          </div>
                        ))}
                    </dl>
                  </div>
                );
              })}
            </div>
          ) : (
            (isEdit ? steps : [current]).map((current) => (
            <div key={current.title} className="mt-4 border-t border-gray-100 pt-4">
              <h2 className="text-base font-semibold text-gray-900">
                <span aria-hidden className="mr-2 empty:hidden">{stepIcon(current.title)}</span>
                {isEdit ? current.title : `${step + 1}. ${current.title}`}
              </h2>
              <p className="text-xs text-gray-500 mb-3">{current.hint}</p>

              {current === steps[0] && !current.documents && (
                <label className="flex items-center gap-4 mb-4 cursor-pointer">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img data-photo src={photo} alt="" className="w-16 h-16 rounded-full object-cover" />
                  ) : (
                    <DefaultAvatar className="w-16 h-16 rounded-full">
                      <span data-photo className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-2xl">👤</span>
                    </DefaultAvatar>
                  )}
                  <span>
                    <span className="block text-sm font-semibold text-gray-800">Upload Profile Photo</span>
                    <span className="block text-xs text-gray-500">JPG or PNG, recommended square image. Optional.</span>
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) toThumbnail(file).then(setPhoto).catch((err) => setError(err.message));
                    }}
                  />
                </label>
              )}

              {current.groups.map((g, gi) => {
                const only = SECTION_KEYS[(g.title || '').trim().toLowerCase()];
                if (only) {
                  const others = g.fields.filter((f) => !OLD_KEYS.includes(f.name));
                  return (
                    <div key={g.title} className="mt-5">
                      {recordCard(
                        only,
                        others.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                            {others.map((f) => (
                              <div key={f.name}>
                                <label className="block text-xs text-gray-600 mb-1">{f.label}</label>
                                {control(f)}
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  );
                }
                return (
                <div key={g.title || gi} className={gi > 0 ? 'mt-5 pt-4 border-t border-gray-100' : ''}>
                  {g.title && (
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">
                      <span aria-hidden className="mr-2 empty:hidden">{stepIcon(g.title)}</span>
                      {g.title}
                    </h3>
                  )}
                  {sectionRows(g.fields, (f) => f.name) ? (
                    <div className="space-y-4">
                      {sectionRows(g.fields, (f) => f.name)!.map((row) => (
                        <div key={row[0].field.name} className="flex flex-wrap gap-4">
                          {row.map(({ field: f, width }) => (
                            <div key={f.name} className={width}>
                              <label className="block text-xs text-gray-600 mb-1">
                                {f.label}
                                {f.required && ' *'}
                              </label>
                              <div className={`relative ${hasFieldIcon(f.name) ? '[&_input]:!pl-10' : ''}`}>
                                <FieldIcon name={f.name} />
                                {control(f)}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {g.fields.map((f) =>
                      f.type === 'check' ? (
                        <label key={f.name} className="col-span-full flex items-center gap-2 text-sm text-gray-800">
                          <input
                            type="checkbox"
                            className="accent-indigo-600"
                            checked={v[f.name] === 'yes'}
                            onChange={(e) => set(f.name, e.target.checked ? 'yes' : '')}
                          />
                          {f.label}
                        </label>
                      ) : f.type === 'file' ? (
                        <label key={f.name} className="col-span-full flex items-center justify-between gap-3 border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50">
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-gray-800">{f.label}</span>
                            <span className="block text-xs text-gray-500 truncate">{files[f.label]?.name || 'PDF, JPG or PNG, up to 5 MB'}</span>
                          </span>
                          <span className="px-3 py-1 rounded-full bg-gray-100 text-xs font-semibold">{files[f.label] ? 'Change' : 'Upload'}</span>
                          <input type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => pickFile(f.label, e)} />
                        </label>
                      ) : (
                        <div key={f.name} className={f.type === 'area' ? 'col-span-full' : ''}>
                          <label className="block text-xs text-gray-600 mb-1">
                            {f.label}
                            {f.required && ' *'}
                          </label>
                          {control(f)}
                        </div>
                      )
                    )}
                  </div>
                  )}
                </div>
              );
              })}
              {current === steps[0] &&
                PERSONAL_KEYS.filter((k) => !current.groups.some((g) => SECTION_KEYS[(g.title || '').trim().toLowerCase()] === k)).map((k) => (
                  <div key={k} className="mt-5">
                    {recordCard(k)}
                  </div>
                ))}

              {current.groups.some((g) => g.fields.some((f) => f.name === 'department_id')) && chosen && !topDepartments.length && (
                <p className="text-xs text-amber-700 mt-3">
                  This company has no departments yet.{' '}
                  <Link href="/settings/organization/departments" className="underline">
                    Create one
                  </Link>{' '}
                  before adding the employee.
                </p>
              )}

              {current.documents && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {DOCUMENTS.map(([name, note]) => (
                    <label key={name} className="flex items-center justify-between gap-3 border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50">
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-gray-800">{name}</span>
                        <span className="block text-xs text-gray-500 truncate">{files[name]?.name || note}</span>
                      </span>
                      <span className="px-3 py-1 rounded-full bg-gray-100 text-xs font-semibold">{files[name] ? 'Change' : 'Upload'}</span>
                      <input type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => pickFile(name, e)} />
                    </label>
                  ))}
                </div>
              )}
            </div>
            ))
          )}

          <div className="sticky bottom-0 z-20 -mx-5 px-5 py-4 mt-5 bg-white/95 backdrop-blur border-t border-gray-200 rounded-b-2xl flex items-center justify-between shadow-[0_-6px_16px_-8px_rgba(0,0,0,0.12)]">
            {isEdit ? (
              <span />
            ) : (
              <button
                onClick={() => (reviewing ? setReviewing(false) : go(step - 1))}
                disabled={!reviewing && step === 0}
                className="h-10 px-5 rounded-full border border-gray-300 bg-white text-sm font-semibold text-gray-600 hover:bg-gray-50 transition disabled:opacity-40"
              >
                Previous
              </button>
            )}
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => router.push('/hr/people/employees')} className="h-10 px-3 text-sm font-semibold text-gray-500 hover:text-gray-800 transition">
                Cancel
              </button>
              {!isEdit && (
                <>
                  <button type="button" disabled={saving} onClick={draftAndLeave} className="h-10 px-6 rounded-full bg-gray-100 text-sm font-semibold text-gray-700 hover:bg-gray-200 transition disabled:opacity-50">
                    Draft
                  </button>
                  <button type="button" disabled={saving} onClick={draftAndStay} className="h-10 px-6 rounded-full border-2 border-indigo-500 bg-white text-sm font-semibold text-indigo-600 hover:bg-indigo-50 transition disabled:opacity-50">
                    Save
                  </button>
                </>
              )}
            <button
              onClick={isEdit ? saveEdit : reviewing ? create : next}
              // Saving before the record and the field list have arrived would blank the employee.
              disabled={saving || (isEdit && (!savedDetails || !catalog.length))}
              className="h-10 px-7 rounded-full bg-indigo-600 text-white text-sm font-semibold shadow-md shadow-indigo-200 hover:bg-indigo-700 hover:shadow-lg transition disabled:opacity-50"
            >
              {isEdit
                ? saving
                  ? 'Saving...'
                  : 'Save Changes'
                : reviewing
                  ? saving
                    ? 'Creating...'
                    : 'Create Employee'
                  : step === steps.length - 1
                    ? 'Review Employee'
                    : 'Save & Continue →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
