'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, subtreeOf, useSelectedCompanyId } from '@/lib/companyScope';
import DatePicker from '@/components/DatePicker';
import { ToastContainer, setFlashToast, useToast } from '@/components/Toast';
import CustomizeFields from './customize-fields';
import { CatalogCategory, CatalogField, allFields, isMandatory } from './form-fields';
import { useStepIcons } from '@/lib/stepIcons';

interface Company {
  id: string;
  name: string;
  organization_id: string;
  parent_company_id?: string | null;
}

/** The company itself and every parent above it: the companies whose items it can use. */
function ownersOf(companies: Company[], id: string): Set<string> {
  const owners = new Set<string>();
  let cur = companies.find((c) => c.id === id);
  while (cur && !owners.has(cur.id)) {
    owners.add(cur.id);
    const parentId = cur.parent_company_id;
    cur = parentId ? companies.find((c) => c.id === parentId) : undefined;
  }
  return owners;
}

interface Created {
  name: string;
  employee_id: string;
  login: string | null;
  password: string | null;
  packet: boolean;
  uploadFailed: string[];
}

type Values = Record<string, string>;
type Row = Record<string, any>;
const EMPTY: Values = {
  employee_id: '', first_name: '', middle_name: '', last_name: '', preferred_name: '', birth_date: '', gender: '', marital_status: '',
  street1: '', street2: '', city: '', province: '', postal_code: '', country: 'Nepal',
  pay_schedule: '', pay_type: '', pay_rate: '', pay_period: '',
  work_phone: '', work_phone_ext: '', mobile_phone: '', home_phone: '', work_email: '', home_email: '',
  hire_date: '', employment_status: 'ACTIVE', job_title: '', reports_to_id: '', company_id: '', department_id: '', division_id: '', location: '',
  access: 'none', system_role: 'Employee',
};

// Fields the new-hire packet asks the employee for, so they are hidden and not sent when the packet is requested.
const PACKET_HIDES = ['gender', 'marital_status', 'street1', 'street2', 'city', 'province', 'postal_code', 'country', 'mobile_phone', 'home_phone'];

const inputClass = 'w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none';
const labelClass = 'block text-xs font-semibold text-gray-700 mb-1.5';
const hintClass = 'text-xs text-gray-500 mt-1.5';
const Req = () => <span className="text-red-500">*</span>;
const OPT = (list: string[]) => list.map((v) => ({ value: v, label: v }));

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const iconFor = useStepIcons();
  return (
    <section className="py-6 border-t border-gray-200 first:border-t-0 first:pt-0 space-y-4">
      <h3 className="text-base font-bold text-gray-900">
        <span aria-hidden className="mr-2 empty:hidden">{iconFor(title)}</span>
        {title}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">{children}</div>
    </section>
  );
}

/** Quick-form values for an employee already saved. */
function quickFromEmployee(e: Row): Values {
  let d: Row = {};
  try {
    d = e.details ? JSON.parse(e.details) : {};
  } catch {
    d = {};
  }
  const day = (iso: unknown) => (typeof iso === 'string' ? iso.slice(0, 10) : '');
  const str = (x: unknown) => (x === null || x === undefined ? '' : String(x));
  return {
    ...EMPTY,
    ...Object.fromEntries(Object.entries(d).map(([k, val]) => [k, str(val)])),
    employee_id: str(e.employee_id),
    first_name: str(e.first_name),
    middle_name: str(e.middle_name),
    last_name: str(e.last_name),
    birth_date: day(e.date_of_birth),
    gender: str(e.gender),
    street1: str(e.permanent_address),
    city: str(e.permanent_city),
    province: str(e.permanent_state),
    postal_code: str(e.permanent_postal),
    country: str(e.permanent_country) || 'Nepal',
    work_phone: str(e.office_phone),
    mobile_phone: str(e.mobile),
    home_phone: str(e.phone),
    work_email: str(e.office_email),
    home_email: str(e.personal_email),
    hire_date: day(e.joined_date),
    employment_status: str(e.employment_status) || 'ACTIVE',
    job_title: str(e.job_title),
    reports_to_id: str(e.reporting_to_id),
    company_id: str(e.company_id),
    department_id: str(e.department_id),
    location: str(e.work_location),
    preferred_name: str(d.preferred_name),
    marital_status: str(d.marital_status),
    street2: str(d.street2),
    pay_schedule: str(d.pay_schedule),
    pay_type: str(d.pay_type),
    pay_rate: str(d.pay_rate),
    pay_period: str(d.pay_period),
    work_phone_ext: str(d.work_extension),
    division_id: str(d.division_id),
    access: str(d.access) || 'none',
    system_role: str(d.system_role) || 'Employee',
  };
}

// Quick-form field -> employee column. Required columns are never sent as null.
const QUICK_COLUMNS: [string, string][] = [
  ['first_name', 'first_name'], ['middle_name', 'middle_name'], ['last_name', 'last_name'], ['birth_date', 'date_of_birth'],
  ['gender', 'gender'], ['street1', 'permanent_address'], ['city', 'permanent_city'], ['province', 'permanent_state'],
  ['postal_code', 'permanent_postal'], ['country', 'permanent_country'], ['work_phone', 'office_phone'],
  ['mobile_phone', 'mobile'], ['home_phone', 'phone'], ['work_email', 'office_email'], ['home_email', 'personal_email'],
  ['hire_date', 'joined_date'], ['employment_status', 'employment_status'], ['job_title', 'job_title'],
  ['reports_to_id', 'reporting_to_id'], ['company_id', 'company_id'], ['department_id', 'department_id'], ['location', 'work_location'],
];
const REQUIRED_TARGETS = ['first_name', 'last_name', 'joined_date', 'employment_status', 'job_title', 'company_id', 'department_id'];
// Quick-form fields kept inside `details`, as create does.
const QUICK_DETAILS = ['preferred_name', 'marital_status', 'street2', 'pay_schedule', 'pay_type', 'pay_rate', 'pay_period', 'division_id', 'access', 'system_role'];

function toUpdateBody(v: Values, existing: Row, extraKeys: string[]): Row {
  const body: Row = {};
  QUICK_COLUMNS.forEach(([from, to]) => {
    const value = (v[from] || '').trim();
    if (value) body[to] = value;
    else if (!REQUIRED_TARGETS.includes(to)) body[to] = null;
  });
  const details: Row = { ...existing };
  [...QUICK_DETAILS, ...extraKeys, 'work_phone_ext'].forEach((key) => {
    const target = key === 'work_phone_ext' ? 'work_extension' : key;
    const value = (v[key] || '').trim();
    if (value) details[target] = value;
    else delete details[target];
  });
  if (v.access !== 'allow') delete details.system_role;
  body.details = details;
  return body;
}

function parseDetails(raw: unknown): Row {
  try {
    return typeof raw === 'string' && raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function QuickAddForm({ companies, editId }: { companies: Company[]; editId?: string }) {
  const isEdit = !!editId;
  const [existingDetails, setExistingDetails] = useState<Row>({});
  const router = useRouter();
  const selected = useSelectedCompanyId();
  const [v, setV] = useState<Values>(EMPTY);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [divisions, setDivisions] = useState<{ id: string; name: string }[]>([]);
  const [locations, setLocations] = useState<{ name: string }[]>([]);
  const [employees, setEmployees] = useState<{ id: string; first_name: string; last_name: string; employee_id: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);
  const [hirePacket, setHirePacket] = useState(false);
  const { toasts, addToast, removeToast } = useToast();
  const [catalog, setCatalog] = useState<CatalogCategory[]>([]);
  const fieldList = useMemo(() => allFields(catalog), [catalog]);
  const shownKeys = useMemo(() => new Set(fieldList.filter((f) => f.on_form).map((f) => f.key)), [fieldList]);
  const extraKeys = useMemo(() => fieldList.filter((f) => !f.builtin && f.field_type !== 'file').map((f) => f.key), [fieldList]);
  useEffect(() => {
    apiClient.getAddEmployeeFormCatalog().then((r) => setCatalog(r.data)).catch(() => setError('Failed to load the form fields'));
  }, []);
  const [customizing, setCustomizing] = useState(false);
  const [files, setFiles] = useState<Record<string, File>>({});


  useEffect(() => {
    apiClient.getEmployees().then((r) => setEmployees(r.data)).catch(() => setEmployees([]));
  }, []);

  // Edit mode: load the saved employee into the form.
  useEffect(() => {
    if (!editId) return;
    apiClient
      .getEmployee(editId)
      .then((r) => {
        setExistingDetails(parseDetails(r.data.details));
        setV(quickFromEmployee(r.data));
      })
      .catch((e) => setError(getErrorMessage(e, 'Failed to load the employee')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  // Choices: the company selected in the top bar and its subsidiaries (everything when "All Companies").
  const scoped = useMemo(() => {
    if (isEdit) return companies;
    const top = selected !== ALL_COMPANIES && !selected.startsWith(ORG_PREFIX) ? companies.find((c) => c.id === selected) : undefined;
    return top ? subtreeOf(companies, top.id) : companies;
  }, [companies, selected]);

  // Start with the top-bar company; move off it if the choice is no longer in the list.
  useEffect(() => {
    if (isEdit || scoped.length === 0) return;
    if (v.company_id && scoped.some((c) => c.id === v.company_id)) return;
    const first = scoped.find((c) => c.id === selected) || scoped[0];
    setV((old) => ({ ...old, company_id: first.id, department_id: '', division_id: '' }));
  }, [scoped, selected, v.company_id]);

  // Company-specific lists.
  useEffect(() => {
    const company = companies.find((c) => c.id === v.company_id);
    if (!company) return;
    const orgId = company.organization_id;
    const owners = ownersOf(companies, company.id);
    const load = (p: Promise<{ data: any[] }>) => p.then((r) => r.data).catch(() => [] as any[]);
    // Whole organization, then keep what this company may use: its own items and its parents'.
    Promise.all([
      load(apiClient.getOrgDepartments(orgId)),
      load(apiClient.getDivisions(orgId)),
      load(apiClient.getLocations(orgId)),
    ]).then(([deps, divs, locs]) => {
      setDepartments(deps.filter((d) => owners.has(d.company_id) && !d.parent_id));
      setDivisions(divs.filter((d) => owners.has(d.company_id)));
      setLocations(locs.filter((l) => owners.has(l.company_id)));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.company_id]);

  const set = (key: string, value: string) => setV((old) => ({ ...old, [key]: value }));

  const text = (key: string, label: string, opts: { required?: boolean; full?: boolean; placeholder?: string; type?: string } = {}) => (
    <div key={key} className={opts.full ? 'md:col-span-2' : ''}>
      <label className={labelClass}>
        {label} {opts.required && <Req />}
      </label>
      <input
        type={opts.type || 'text'}
        className={inputClass}
        value={v[key] || ''}
        onChange={(e) => set(key, e.target.value)}
        placeholder={opts.placeholder}
        disabled={isEdit && key === 'employee_id'}
      />
    </div>
  );
  const select = (key: string, label: string, options: { value: string; label: string }[], opts: { required?: boolean; hint?: string } = {}) => (
    <div key={key}>
      <label className={labelClass}>
        {label} {opts.required && <Req />}
      </label>
      <select className={inputClass} value={v[key] || ''} onChange={(e) => set(key, e.target.value)}>
        <option value="">-Select-</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {opts.hint && <p className={hintClass}>{opts.hint}</p>}
    </div>
  );
  const date = (key: string, label: string, required?: boolean) => (
    <div key={key}>
      <label className={labelClass}>
        {label} {required && <Req />}
      </label>
      <DatePicker value={v[key] || ''} onChange={(x) => set(key, x)} className={inputClass} placeholder="yyyy-mm-dd" />
    </div>
  );

  // Fields with their own choices or layout; the rest are drawn from their definition.
  const special: Record<string, () => React.ReactNode> = {
    employment_status: () =>
      select('employment_status', 'Employment Status', [
        { value: 'ACTIVE', label: 'Active' }, { value: 'ON_LEAVE', label: 'On Leave' }, { value: 'INACTIVE', label: 'Inactive' },
      ]),
    reports_to_id: () => select('reports_to_id', 'Reports To', employees.map((e) => ({ value: e.id, label: `${e.first_name} ${e.last_name} (${e.employee_id})` }))),
    company_id: () => (
      <div key="company_id">
        <label className={labelClass}>
          Company <Req />
        </label>
        <select
          className={inputClass}
          value={v.company_id}
          onChange={(e) => setV((old) => ({ ...old, company_id: e.target.value, department_id: '', division_id: '' }))}
        >
          {scoped.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <p className={hintClass}>Visible to this company and its subsidiaries only.</p>
      </div>
    ),
    department_id: () =>
      select('department_id', 'Department', departments.map((d) => ({ value: d.id, label: d.name })), {
        required: true,
        hint: departments.length ? undefined : 'No departments for this company yet. Add them under Organization > Departments.',
      }),
    division_id: () => select('division_id', 'Division', divisions.map((d) => ({ value: d.id, label: d.name }))),
    location: () => select('location', 'Location', locations.map((l) => ({ value: l.name, label: l.name }))),
  };

  const field = (f: CatalogField) => {
    if (special[f.key]) return special[f.key]();
    if (f.field_type === 'date') return date(f.key, f.label, isMandatory(f));
    if (f.field_type === 'select') return select(f.key, f.label, OPT(f.options || []), { required: isMandatory(f) });
    if (f.field_type === 'area') {
      return (
        <div key={f.key} className="md:col-span-2">
          <label className={labelClass}>{f.label}</label>
          <textarea rows={3} maxLength={500} className={inputClass} value={v[f.key] || ''} onChange={(e) => set(f.key, e.target.value)} />
        </div>
      );
    }
    if (f.field_type === 'file') {
      return (
        <div key={f.key}>
          <label className={labelClass}>{f.label}</label>
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            className={inputClass}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file && file.size > 5 * 1024 * 1024) {
                e.target.value = '';
                return setError(`${f.label} is larger than 5 MB`);
              }
              setError('');
              setFiles((old) => {
                const next = { ...old };
                if (file) next[f.label] = file;
                else delete next[f.label];
                return next;
              });
            }}
          />
          <p className={hintClass}>{files[f.label]?.name || 'PDF, JPG or PNG, up to 5 MB'}</p>
        </div>
      );
    }
    return text(f.key, f.label, { required: isMandatory(f), type: f.field_type });
  };

  /** Uploads the chosen files; returns the names of those that failed. */
  const uploadFiles = async (employeeId: string) => {
    const failed: string[] = [];
    for (const f of fieldList) {
      const file = files[f.label];
      if (!file || !shownKeys.has(f.key)) continue;
      await apiClient.uploadEmployeeDocument(employeeId, f.label.replace(/ \*.*\*$/, ''), file).catch(() => failed.push(f.label));
    }
    return failed;
  };

  const sections = catalog
    .flatMap((c) => c.subcategories)
    .map((sub) => ({ title: sub.name, fields: sub.fields.filter((f) => shownKeys.has(f.key) && !(hirePacket && PACKET_HIDES.includes(f.key))) }))
    .filter((sub) => sub.fields.length);

  const submit = async (packet: boolean) => {
    setError('');
    const need: [string, string][] = [
      ['first_name', 'First name'], ['last_name', 'Last name'], ['hire_date', 'Hire date'],
      ['job_title', 'Job title'], ['company_id', 'Company'], ['department_id', 'Department'],
    ];
    const missing = need.find(([k]) => !v[k].trim());
    if (missing) return setError(`${missing[1]} is required`);
    const unfilled = allFields(catalog).find(
      (f) =>
        shownKeys.has(f.key) &&
        isMandatory(f) &&
        !(f.key === 'reports_to_id' && employees.length === 0) &&
        (f.field_type === 'file' ? !files[f.label] : !(v[f.key] || '').trim())
    );
    if (unfilled) return setError(`${unfilled.label} is required`);
    if (!v.work_email && !v.home_email) return setError('Enter a work email or a home email');

    if (isEdit) {
      setSaving(true);
      try {
        await apiClient.updateEmployee(editId!, toUpdateBody(v, existingDetails, extraKeys));
        const failed = await uploadFiles(editId!);
        if (failed.length) setError(`Saved, but these files could not be uploaded: ${failed.join(', ')}`);
        else {
          setFlashToast('Employee updated successfully');
          router.push('/hr/people/employees');
        }
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to save the employee'));
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, string> = {};
      const extra: Record<string, string> = {};
      Object.entries(v).forEach(([k, val]) => {
        if (val === '' || (k === 'system_role' && v.access !== 'allow')) return;
        // Fields removed from the form are not sent, apart from the built-in defaults.
        const onForm = shownKeys.has(k) || ['employment_status', 'access', 'system_role'].includes(k);
        if (!onForm) return;
        if (extraKeys.includes(k)) extra[k] = val.trim();
        else body[k] = val.trim();
      });
      // Hidden fields are not sent: the packet collects them from the employee.
      if (hirePacket) PACKET_HIDES.forEach((k) => delete body[k]);
      if (packet) body.hire_packet = 'yes';

      const res = await apiClient.createQuickEmployee(Object.keys(extra).length ? { ...body, extra } : body);
      const uploadFailed = await uploadFiles(res.data.employee.id);
      setFiles({});
      addToast(packet ? 'Employee created and new hire packet requested' : 'Employee created successfully', 'success');
      setCreated({
        uploadFailed,
        name: `${v.first_name.trim()} ${v.last_name.trim()}`,
        employee_id: res.data.employee.employee_id,
        login: res.data.username,
        password: res.data.temporary_password,
        packet,
      });
      setHirePacket(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create the employee'));
    } finally {
      setSaving(false);
    }
  };

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (created) {
    return (
      <div className="mt-3 w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8 max-w-2xl">
        <ToastContainer toasts={toasts} onClose={removeToast} />
        <h2 className="text-xl font-bold text-gray-900">Employee created</h2>
        <p className="text-xs text-gray-500 mt-1 mb-6">
          {created.name} · Employee ID {created.employee_id}
        </p>
        {created.uploadFailed.length > 0 && (
          <p className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            These files could not be uploaded: {created.uploadFailed.join(', ')}.
          </p>
        )}
        {created.packet && (
          <p className="mb-4 p-3 rounded-lg bg-indigo-50 border border-indigo-100 text-sm text-gray-700">
            New hire packet requested. Sending it is not set up yet, so nothing has been emailed to the employee.
          </p>
        )}
        {created.login ? (
          <div className="space-y-4">
            <div>
              <p className={labelClass}>Login</p>
              <p className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-gray-50">{created.login}</p>
            </div>
            <div>
              <p className={labelClass}>Temporary password</p>
              <div className="flex gap-2">
                <p className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-mono bg-gray-50">{created.password}</p>
                <button type="button" onClick={() => copy(created.password || '')} className="px-5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-xs text-amber-700 mt-2">This password is shown only once. Give it to the user now.</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-600">No login was created because access is set to No Access.</p>
        )}
        <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => {
              setCreated(null);
              setV({ ...EMPTY, company_id: v.company_id });
            }}
            className="px-5 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50"
          >
            Add another
          </button>
          <button type="button" onClick={() => router.push('/hr/people/employees')} className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700">
            Back to employees
          </button>
        </div>
      </div>
    );
  }

  if (customizing) {
    return (
      <CustomizeFields
        catalog={catalog}
        onCancel={() => setCustomizing(false)}
        onSave={async (keys) => {
          const res = await apiClient.saveAddEmployeeFormSelection(keys);
          setCatalog(res.data);
          setCustomizing(false);
          addToast('Add Employee form saved', 'success');
        }}
      />
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="mt-3 w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8"
    >
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Quick Employee</h2>
          <p className="text-xs text-gray-500 mt-1">HR / People / Employees / Quick</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setCustomizing(true)} className="px-4 py-2 border border-indigo-500 text-indigo-600 text-sm font-semibold rounded-lg hover:bg-indigo-50">
            Customize Add Employee Form
          </button>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-green-50 text-green-700">New Record</span>
        </div>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

      {!isEdit && (
      <div className="mb-6 p-5 rounded-xl border border-gray-200 bg-gray-50">
        <label className="flex items-center gap-3 text-sm font-semibold text-gray-900 cursor-pointer">
          <input type="checkbox" className="accent-indigo-600 w-4 h-4" checked={hirePacket} onChange={(e) => setHirePacket(e.target.checked)} />
          Send this new employee a new hire packet
        </label>
        {hirePacket && (
          <p className="mt-3 text-sm text-gray-700">
            The employee completes their own personal details, signs paperwork and sees their team. Packet email:{' '}
            <span className="font-medium">{v.work_email || v.home_email || 'add a work or home email below'}</span>
          </p>
        )}
      </div>
      )}

      {sections.map((s) => (
        <Section key={s.title} title={s.title}>
          {s.fields.map(field)}
        </Section>
      ))}

      <Section title="Self-service Access">
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            ['allow', 'Allow Access', 'They can log in with the access level you choose.'],
            ['none', 'No Access', 'They will not be able to log in.'],
          ].map(([key, title, note]) => (
            <button
              key={key}
              type="button"
              onClick={() => set('access', key)}
              className={`text-left p-4 rounded-xl border-2 transition ${v.access === key ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}
            >
              <span className="block text-sm font-semibold text-gray-900">{title}</span>
              <span className="block text-xs text-gray-600 mt-1">{note}</span>
            </button>
          ))}
        </div>
        {isEdit && <p className="md:col-span-2 text-xs text-gray-500">Changing the login is not supported here yet. Profile and details are saved.</p>}
        {v.access === 'allow' && select('system_role', 'System Role', OPT(['Employee', 'Manager', 'HR', 'Payroll', 'Admin']))}
      </Section>

      <div className="sticky bottom-0 z-20 -mx-8 px-8 py-4 mt-2 bg-white/95 backdrop-blur border-t border-gray-200 rounded-b-2xl flex justify-end items-center gap-4">
        <button type="button" onClick={() => router.push('/hr/people/employees')} className="text-sm font-semibold text-indigo-600 hover:underline">
          Cancel
        </button>
        {hirePacket && (
          <button
            type="button"
            disabled={saving}
            onClick={() => submit(true)}
            className="px-5 py-2 border border-indigo-500 text-indigo-600 text-sm font-semibold rounded-lg hover:bg-indigo-50 disabled:opacity-50"
          >
            Save &amp; Create New Hire Packet
          </button>
        )}
        <button type="submit" disabled={saving} className="px-6 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50">
          {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Save'}
        </button>
      </div>
    </form>
  );
}
