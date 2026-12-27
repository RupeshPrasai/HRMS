'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import DatePicker from '@/components/DatePicker';
import SelectWithAdd from '@/components/SelectWithAdd';
import QuickAddForm from './new/quick-form';

type Values = Record<string, string>;
type Option = { value: string; label: string };
type Row = Record<string, any>;

interface Field {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'date' | 'select' | 'add' | 'area' | 'check';
  required?: boolean;
  options?: Option[];
  defaults?: string[];
  placeholder?: string;
  full?: boolean;
}
interface Group {
  title?: string;
  fields: Field[];
}
interface Step {
  title: string;
  hint: string;
  groups: Group[];
}

const DRAFT_KEY = 'employee-draft';
// Columns the record always needs, so a cleared value is never sent as null.
const REQUIRED_COLUMNS = ['employee_id', 'first_name', 'last_name', 'employment_type', 'employment_status', 'joined_date', 'company_id'];

/** Form values for an employee already saved (reverse of how create() stores them). */
function fromEmployee(e: Row): Values {
  const next: Values = { ...INITIAL };
  let details: Row = {};
  try {
    details = e.details ? JSON.parse(e.details) : {};
  } catch {
    details = {};
  }
  Object.entries(details).forEach(([k, val]) => {
    if (val !== null && val !== undefined && val !== '') next[k] = String(val);
  });
  const set = (k: string, val: unknown) => {
    if (val !== null && val !== undefined && val !== '') next[k] = String(val);
  };
  const day = (iso: unknown) => (typeof iso === 'string' ? iso.slice(0, 10) : undefined);

  set('employee_id', e.employee_id);
  set('first_name', e.first_name);
  set('middle_name', e.middle_name);
  set('last_name', e.last_name);
  set('gender', e.gender);
  set('date_of_birth', day(e.date_of_birth));
  set('nationality', e.nationality);
  set('personal_email', e.personal_email);
  set('mobile', e.mobile);
  set('phone', e.phone);
  set('permanent_country', e.permanent_country);
  set('permanent_state', e.permanent_state);
  set('permanent_city', e.permanent_city);
  set('permanent_postal', e.permanent_postal);
  set('permanent_address', e.permanent_address);
  const sameAddress =
    e.current_address === e.permanent_address &&
    e.current_city === e.permanent_city &&
    e.current_state === e.permanent_state &&
    e.current_postal === e.permanent_postal &&
    e.current_country === e.permanent_country;
  next.same_address = sameAddress ? 'yes' : '';
  if (!sameAddress) set('current_address', e.current_address);
  set('employment_type', e.employment_type);
  set('employment_status', e.employment_status);
  set('joined_date', day(e.joined_date));
  set('reporting_to_id', e.reporting_to_id);
  set('company_id', e.company_id);
  set('job_title', e.job_title);
  set('work_location', e.work_location);
  set('office_email', e.office_email);
  set('office_phone', e.office_phone);
  // The form picks a parent department and an optional team under it.
  if (e.department?.parent_id) {
    set('team_id', e.department_id);
    set('department_id', e.department.parent_id);
  } else {
    set('department_id', e.department_id);
  }
  return next;
}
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
  gender: 'Prefer not to say',
  nationality: 'Nepali',
  permanent_country: 'Nepal',
  employment_type: 'PERMANENT',
  employment_status: 'ACTIVE',
  currency: 'NPR',
  pay_frequency: 'Monthly',
  perm_view_info: 'yes',
  perm_leave: 'yes',
  perm_payslips: 'yes',
  perm_contact: 'yes',
  perm_attendance: 'yes',
  send_invitation: 'yes',
  require_password_setup: 'yes',
};

// Sent as real employee columns; everything else goes into `details`.
const COLUMNS = [
  'employee_id', 'first_name', 'middle_name', 'last_name', 'gender', 'date_of_birth', 'nationality', 'personal_email',
  'mobile', 'phone', 'permanent_country', 'permanent_state', 'permanent_city', 'permanent_postal', 'permanent_address',
  'current_country', 'current_state', 'current_city', 'current_postal', 'current_address', 'employment_type',
  'employment_status', 'joined_date', 'reporting_to_id', 'company_id', 'job_level', 'office_email', 'office_phone',
];

const same = (list: string[]) => list.map((v) => ({ value: v, label: v }));
const named = (rows: Row[]) => rows.map((r) => ({ value: r.id, label: r.name }));
const person = (e: Row) => ({ value: e.id, label: `${e.first_name} ${e.last_name} (${e.employee_id})` });

const inputClass =
  'w-full px-4 py-2 border border-gray-200 rounded-2xl text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';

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
  const [v, setV] = useState<Values>(INITIAL);
  const [step, setStep] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState('');
  const [files, setFiles] = useState<Record<string, File>>({});
  const [created, setCreated] = useState<{ failed: string[] } | null>(null);
  const [mode, setMode] = useState<'full' | 'quick'>('quick');
  const [orgs, setOrgs] = useState<Row[]>([]);
  const [employees, setEmployees] = useState<Row[]>([]);
  const [data, setData] = useState<Record<string, Row[]>>({});

  const company = orgs.flatMap((o) => (o.companies || []).map((c: Row) => ({ ...c, organization_id: o.id }))) as Row[];
  const chosen = company.find((c) => c.id === v.company_id);

  useEffect(() => {
    const draft = isEdit ? null : sessionStorage.getItem(DRAFT_KEY);
    if (draft) setV({ ...INITIAL, ...JSON.parse(draft) });
    apiClient.getOrganizations().then((r) => setOrgs(r.data)).catch((e) => setError(getErrorMessage(e, 'Failed to load companies')));
    apiClient.getEmployees().then((r) => setEmployees(r.data)).catch(() => setEmployees([]));
    if (!isEdit) apiClient
      .getNextEmployeeId()
      .then((r) => setV((old) => (old.employee_id ? old : { ...old, employee_id: r.data.employee_id })))
      .catch(() => {});
  }, []);

  // Edit mode: fill the form from the saved employee.
  useEffect(() => {
    if (!editId) return;
    apiClient
      .getEmployee(editId)
      .then((r) => {
        setV(fromEmployee(r.data));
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

  useEffect(() => {
    if (!chosen) return setData({});
    const orgId = chosen.organization_id;
    const cid = chosen.id;
    // The company itself and its parents: what this company is allowed to use.
    const owners = new Set<string>();
    for (let c: Row | undefined = chosen; c && !owners.has(c.id); c = company.find((x) => x.id === c!.parent_company_id)) owners.add(c.id);

    const load = (p: Promise<{ data: Row[] }>) => p.then((r) => r.data).catch(() => [] as Row[]);
    Promise.all([
      load(apiClient.getBusinessUnits(orgId, cid)),
      // Divisions, departments and locations: this company's own items plus its parents' (see owners below).
      load(apiClient.getDivisions(orgId)),
      load(apiClient.getOrgDepartments(orgId)),
      load(apiClient.getCostCenters(orgId)),
      load(apiClient.getJobFamilies(orgId)),
      load(apiClient.getJobProfiles(orgId)),
      load(apiClient.getLocations(orgId)),
    ]).then(([units, divisions, departments, costCenters, families, profiles, locations]) =>
      setData({
        units,
        divisions: divisions.filter((x) => owners.has(x.company_id)),
        departments: departments.filter((x) => owners.has(x.company_id)),
        costCenters: costCenters.filter((c) => owners.has(c.company_id)),
        families: families.filter((f) => !f.company_id || owners.has(f.company_id)),
        profiles,
        locations: locations.filter((x) => owners.has(x.company_id)),
      })
    );
  }, [chosen?.id]);

  // Changing a parent choice clears the choices that depend on it.
  const set = (name: string, value: string) => {
    const resets: Record<string, string[]> = {
      company_id: ['business_unit_id', 'division_id', 'department_id', 'team_id', 'cost_center_id', 'job_family', 'work_location'],
      business_unit_id: ['division_id', 'department_id', 'team_id'],
      division_id: ['department_id', 'team_id'],
      department_id: ['team_id'],
      job_family: ['job_title'],
    };
    setV((old) => {
      const next = { ...old, [name]: value };
      (resets[name] || []).forEach((k) => delete next[k]);
      return next;
    });
  };

  const d = (key: string) => data[key] || [];
  const departments = d('departments');
  const divisionIds = new Set(d('divisions').filter((x) => !v.business_unit_id || x.business_unit_id === v.business_unit_id).map((x) => x.id));
  const topDepartments = departments.filter(
    (x) => !x.parent_id && (v.division_id ? x.division_id === v.division_id : !v.business_unit_id || divisionIds.has(x.division_id))
  );
  const teams = departments.filter((x) => x.parent_id === v.department_id);
  const profiles = d('profiles').filter((p) => p.status !== 'Inactive' && (!v.job_family || !p.job_family || p.job_family === v.job_family));
  const managers = useMemo(() => employees.map(person), [employees]);

  const steps: Step[] = [
    {
      title: 'Personal Information',
      hint: "Enter the employee's legal identity and personal details.",
      groups: [
        {
          fields: [
            { name: 'employee_id', label: 'Employee ID', required: true },
            { name: 'salutation', label: 'Salutation', type: 'add', defaults: ['Mr.', 'Mrs.', 'Ms.', 'Dr.'] },
            { name: 'first_name', label: 'First Name', required: true, placeholder: 'First name' },
            { name: 'middle_name', label: 'Middle Name', placeholder: 'Middle name' },
            { name: 'last_name', label: 'Last Name', required: true, placeholder: 'Last name' },
            { name: 'preferred_name', label: 'Preferred Name', placeholder: 'Preferred name' },
            { name: 'gender', label: 'Gender', type: 'select', options: same(['Female', 'Male', 'Other', 'Prefer not to say']) },
            { name: 'date_of_birth', label: 'Date of Birth', type: 'date' },
            { name: 'marital_status', label: 'Marital Status', type: 'select', options: same(['Single', 'Married', 'Divorced', 'Widowed']) },
            { name: 'nationality', label: 'Nationality', type: 'add', defaults: ['Nepali', 'Indian', 'Chinese'] },
            { name: 'blood_group', label: 'Blood Group', type: 'select', options: same(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']) },
          ],
        },
        {
          title: 'Identity Information',
          fields: [
            { name: 'citizenship_number', label: 'Citizenship Number', placeholder: 'Enter citizenship number' },
            { name: 'pan_number', label: 'PAN Number', placeholder: 'Enter PAN number' },
            { name: 'passport_number', label: 'Passport Number', placeholder: 'If applicable' },
            { name: 'passport_expiry', label: 'Passport Expiry', type: 'date' },
          ],
        },
      ],
    },
    {
      title: 'Contact Information',
      hint: 'Employee communication and residential details.',
      groups: [
        {
          title: 'Primary Contact',
          fields: [
            { name: 'personal_email', label: 'Personal Email', type: 'email', required: true, placeholder: 'employee@email.com' },
            { name: 'office_phone', label: 'Work Phone', placeholder: 'Work phone' },
            { name: 'mobile', label: 'Mobile Number', required: true, placeholder: '+977 98XXXXXXXX' },
            { name: 'phone', label: 'Home Phone', placeholder: 'Home phone' },
            { name: 'office_email', label: 'Work Email', type: 'email', placeholder: 'employee@company.com' },
          ],
        },
        {
          title: 'Permanent Address',
          fields: [
            { name: 'permanent_country', label: 'Country', type: 'add', defaults: ['Nepal', 'India', 'China'] },
            { name: 'permanent_state', label: 'Province', type: 'add', defaults: ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'] },
            { name: 'district', label: 'District', placeholder: 'District' },
            { name: 'permanent_city', label: 'Municipality / Rural Municipality', placeholder: 'Municipality' },
            { name: 'ward_number', label: 'Ward Number', placeholder: 'Ward number' },
            { name: 'permanent_postal', label: 'Postal Code', placeholder: 'Postal code' },
            { name: 'permanent_address', label: 'Street / Tole / Address', type: 'area', full: true, placeholder: 'Full permanent address' },
            { name: 'street2', label: 'Address Line 2', full: true, placeholder: 'Apartment, floor, landmark (optional)' },
            { name: 'same_address', label: 'Current address same as permanent address', type: 'check', full: true },
            ...(v.same_address === 'yes'
              ? []
              : [{ name: 'current_address', label: 'Current Address', type: 'area' as const, full: true, placeholder: 'Full current address' }]),
          ],
        },
        {
          title: 'Emergency Contact',
          fields: [
            { name: 'emergency_name', label: 'Contact Person', placeholder: 'Full name' },
            { name: 'emergency_relationship', label: 'Relationship', type: 'add', defaults: ['Spouse', 'Parent', 'Sibling', 'Child', 'Friend'] },
            { name: 'emergency_number', label: 'Contact Number', placeholder: '+977' },
            { name: 'emergency_alternative', label: 'Alternative Number', placeholder: 'Optional' },
          ],
        },
      ],
    },
    {
      title: 'Employment Details',
      hint: "Define the employee's employment relationship with the organization.",
      groups: [
        {
          fields: [
            {
              name: 'employment_type', label: 'Employment Type', type: 'select', required: true,
              options: [
                { value: 'PERMANENT', label: 'Permanent' }, { value: 'PROBATION', label: 'Probation' },
                { value: 'CONTRACT', label: 'Contract' }, { value: 'PART_TIME', label: 'Part-time' },
                { value: 'TEMPORARY', label: 'Temporary' }, { value: 'INTERN', label: 'Intern' },
              ],
            },
            {
              name: 'employment_status', label: 'Employee Status', type: 'select', required: true,
              options: [{ value: 'ACTIVE', label: 'Active' }, { value: 'INACTIVE', label: 'Inactive' }, { value: 'ON_LEAVE', label: 'On Leave' }],
            },
            { name: 'joined_date', label: 'Hire Date', type: 'date', required: true },
            { name: 'probation_end_date', label: 'Probation End Date', type: 'date' },
            { name: 'contract_start_date', label: 'Contract Start Date', type: 'date' },
            { name: 'contract_end_date', label: 'Contract End Date', type: 'date' },
            { name: 'confirmation_date', label: 'Confirmation Date', type: 'date' },
            { name: 'notice_period', label: 'Notice Period', type: 'add', defaults: ['15 days', '30 days', '60 days', '90 days'] },
            { name: 'recruitment_source', label: 'Recruitment Source', type: 'add', defaults: ['Referral', 'Job Portal', 'Agency', 'Campus', 'Direct'] },
            { name: 'previous_employee_id', label: 'Previous Employee ID', placeholder: 'For rehire, if applicable' },
          ],
        },
        {
          title: 'Reporting Relationship',
          fields: [
            // Required once there is somebody to report to.
            { name: 'reporting_to_id', label: 'Reporting Manager', type: 'select', required: managers.length > 0, options: managers, full: true },
            { name: 'functional_manager_id', label: 'Secondary / Functional Manager', type: 'select', options: managers, full: true },
            { name: 'agreement_reference', label: 'Employment Agreement Reference', full: true, placeholder: 'Contract or appointment letter number' },
          ],
        },
      ],
    },
    {
      title: 'Organization',
      hint: 'Connect the employee to your organizational hierarchy and job architecture.',
      groups: [
        {
          title: 'Organization Structure',
          fields: [
            { name: 'company_id', label: 'Company / Legal Entity', type: 'select', required: true, options: named(company) },
            { name: 'business_unit_id', label: 'Business Unit', type: 'select', required: d('units').length > 0, options: named(d('units')) },
            { name: 'division_id', label: 'Division', type: 'select', options: named(d('divisions').filter((x) => divisionIds.has(x.id))) },
            { name: 'department_id', label: 'Department', type: 'select', required: true, options: named(topDepartments) },
            { name: 'team_id', label: 'Subdepartment / Team', type: 'select', options: named(teams) },
            { name: 'cost_center_id', label: 'Cost Center', type: 'select', required: d('costCenters').length > 0, options: named(d('costCenters')) },
          ],
        },
        {
          title: 'Job Architecture',
          fields: [
            { name: 'job_family', label: 'Job Family', type: 'select', required: d('families').length > 0, options: same(d('families').map((f) => f.name)) },
            profiles.length > 0
              ? { name: 'job_title', label: 'Job Profile', type: 'select', required: true, options: same(profiles.map((p) => p.title)) }
              : { name: 'job_title', label: 'Job Title', required: true, placeholder: 'No job profiles yet, type a title' },
            { name: 'position', label: 'Position', type: 'add', defaults: [] },
            { name: 'job_grade', label: 'Job Grade', type: 'add', defaults: [] },
            { name: 'job_level', label: 'Job Level', type: 'select', options: same(['Entry', 'Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Director', 'Executive']) },
            { name: 'employment_category', label: 'Employment Category', type: 'add', defaults: ['Staff', 'Officer', 'Manager', 'Executive'] },
          ],
        },
        {
          title: 'Organizational Assignment',
          fields: [
            { name: 'work_location', label: 'Work Location', type: 'select', required: d('locations').length > 0, options: same(d('locations').map((l) => l.name)) },
            { name: 'work_arrangement', label: 'Work Arrangement', type: 'select', options: same(['On-site', 'Hybrid', 'Remote']) },
          ],
        },
      ],
    },
    {
      title: 'Compensation & Payroll',
      hint: 'Configure salary, payment frequency and statutory payroll details.',
      groups: [
        {
          title: 'Compensation',
          fields: [
            { name: 'salary_structure', label: 'Salary Structure', type: 'add', defaults: ['Standard'], required: true },
            { name: 'currency', label: 'Currency', type: 'add', defaults: ['NPR', 'USD', 'INR'] },
            { name: 'basic_salary', label: 'Basic Salary', type: 'number', required: true, placeholder: 'Enter amount' },
            { name: 'pay_frequency', label: 'Pay Frequency', type: 'select', options: same(['Monthly', 'Bi-weekly', 'Weekly', 'Annual']) },
            { name: 'pay_schedule', label: 'Pay Schedule', type: 'select', options: same(['Monthly', 'Bi-weekly', 'Weekly']) },
            { name: 'pay_type', label: 'Pay Type', type: 'select', options: same(['Salary', 'Hourly']) },
            { name: 'pay_rate', label: 'Pay Rate (NPR)', type: 'number', placeholder: 'Rs' },
            { name: 'pay_period', label: 'Per', type: 'select', options: same(['Month', 'Hour', 'Day']) },
          ],
        },
        {
          title: 'Allowances & Benefits',
          fields: [
            { name: 'dearness_allowance', label: 'Dearness / Cost of Living Allowance', type: 'number', placeholder: 'Amount' },
            { name: 'housing_allowance', label: 'Housing Allowance', type: 'number', placeholder: 'Amount' },
            { name: 'transport_allowance', label: 'Transport Allowance', type: 'number', placeholder: 'Amount' },
            { name: 'other_allowances', label: 'Other Allowances', type: 'number', placeholder: 'Amount' },
          ],
        },
        {
          title: 'Nepal Payroll & Statutory Details',
          fields: [
            { name: 'pan_number', label: 'PAN Number', placeholder: 'Employee PAN' },
            { name: 'ssf_number', label: 'SSF Number', placeholder: 'Social Security Fund ID' },
            { name: 'pf_number', label: 'PF / Provident Fund Number', placeholder: 'If applicable' },
            { name: 'tax_category', label: 'Tax Regime / Payroll Category', type: 'add', defaults: ['Single', 'Married'] },
          ],
        },
        {
          title: 'Bank Account',
          fields: [
            { name: 'bank_name', label: 'Bank Name', placeholder: 'Bank name' },
            { name: 'bank_branch', label: 'Branch', placeholder: 'Branch' },
            { name: 'account_holder', label: 'Account Holder Name', placeholder: 'Account holder' },
            { name: 'account_number', label: 'Account Number', placeholder: 'Bank account number' },
          ],
        },
      ],
    },
    {
      title: 'Work Information',
      hint: "Configure the employee's working schedule and workplace arrangements.",
      groups: [
        {
          fields: [
            { name: 'work_schedule', label: 'Work Schedule', type: 'add', defaults: ['General', 'Morning', 'Evening', 'Night', 'Flexible'], required: true },
            { name: 'weekly_hours', label: 'Weekly Working Hours', type: 'number', placeholder: 'e.g. 40' },
            { name: 'work_days', label: 'Work Days', type: 'add', defaults: ['Sunday - Friday', 'Monday - Friday', 'Monday - Saturday'] },
            { name: 'attendance_policy', label: 'Attendance Policy', type: 'add', defaults: ['Standard'] },
            { name: 'leave_policy', label: 'Leave Policy', type: 'add', defaults: ['Standard'] },
            { name: 'holiday_calendar', label: 'Holiday Calendar', type: 'add', defaults: ['Nepal'] },
          ],
        },
        {
          title: 'Additional Work Details',
          fields: [
            { name: 'shift', label: 'Shift Assignment', type: 'add', defaults: ['Day', 'Night'] },
            { name: 'desk_number', label: 'Workstation / Desk', placeholder: 'Desk number' },
            { name: 'asset', label: 'Company Asset Assignment', type: 'add', defaults: ['Laptop', 'Desktop', 'Mobile Phone'] },
            { name: 'work_extension', label: 'Work Phone Extension', placeholder: 'Extension number' },
          ],
        },
      ],
    },
    { title: 'Documents', hint: 'PDF, JPG or PNG, up to 5 MB each. Files are uploaded when the employee is created.', groups: [] },
    {
      title: 'System Access',
      hint: "Record the employee's intended account and permissions. No login account or invitation is created yet.",
      groups: [
        {
          fields: [
            { name: 'access', label: 'Self-Service Access', type: 'select', full: true, options: [{ value: 'allow', label: 'Allow access' }, { value: 'none', label: 'No access' }] },
            { name: 'login_email', label: 'Login Email', type: 'email', required: true, full: true, placeholder: 'employee@company.com' },
            { name: 'username', label: 'Username', placeholder: 'Username' },
            { name: 'system_role', label: 'System Role', type: 'select', required: true, options: same(['Employee', 'Manager', 'HR', 'Payroll', 'Admin']) },
            { name: 'access_scope', label: 'Access Scope', type: 'select', full: true, options: same(['Self only', 'Team', 'Department', 'Company']) },
          ],
        },
        {
          title: 'Employee Self-Service Permissions',
          fields: [
            { name: 'perm_view_info', label: 'View personal information', type: 'check', full: true },
            { name: 'perm_leave', label: 'Apply for leave', type: 'check', full: true },
            { name: 'perm_payslips', label: 'View payslips', type: 'check', full: true },
            { name: 'perm_contact', label: 'Update contact information', type: 'check', full: true },
            { name: 'perm_attendance', label: 'View attendance', type: 'check', full: true },
          ],
        },
        {
          title: 'Account Activation',
          fields: [
            { name: 'send_invitation', label: 'Send account invitation after employee creation', type: 'check', full: true },
            { name: 'require_password_setup', label: 'Require password setup on first login', type: 'check', full: true },
          ],
        },
      ],
    },
  ];

  const fieldsOf = (s: Step) => s.groups.flatMap((g) => g.fields);

  const problem = (s: Step) => {
    for (const f of fieldsOf(s)) {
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

  const create = async () => {
    setSaving(true);
    setError('');
    try {
      const payload: Row = {};
      const details: Row = {};
      Object.entries(v).forEach(([key, value]) => {
        if (!value) {
          // When editing, a cleared field must be cleared on the record too.
          if (isEdit && COLUMNS.includes(key) && !REQUIRED_COLUMNS.includes(key)) payload[key] = null;
          return;
        }
        if (COLUMNS.includes(key)) payload[key] = value;
        else if (!['department_id', 'job_title', 'work_location'].includes(key)) details[key] = value;
      });
      if (v.same_address === 'yes') {
        ['country', 'state', 'city', 'postal', 'address'].forEach((k) => {
          if (v[`permanent_${k}`]) payload[`current_${k}`] = v[`permanent_${k}`];
        });
      }
      const body = {
        ...payload,
        department_id: v.team_id || v.department_id,
        job_title: v.job_title,
        ...(v.work_location ? { work_location: v.work_location } : isEdit ? { work_location: null } : {}),
        email: v.office_email || v.login_email,
        ...(photo ? { profile_photo_url: photo } : {}),
        details,
      };
      const res = isEdit ? await apiClient.updateEmployee(editId!, body) : await apiClient.createEmployee(body);
      const employeeId = isEdit ? editId! : res.data.id;
      if (!isEdit) sessionStorage.removeItem(DRAFT_KEY);

      const failed: string[] = [];
      for (const [type, file] of Object.entries(files)) {
        await apiClient.uploadEmployeeDocument(employeeId, type, file).catch(() => failed.push(type));
      }
      if (failed.length) setCreated({ failed });
      else router.push('/hr/people/employees');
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
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        );
      case 'add':
        return (
          <SelectWithAdd
            storageKey={`employee-options:${f.name}`}
            defaults={f.defaults!}
            value={value}
            onChange={(x) => set(f.name, x)}
            placeholder="Select"
            noun={f.label.toLowerCase()}
            inputClass={inputClass}
          />
        );
      case 'area':
        return <textarea rows={2} value={value} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} className={inputClass} />;
      default:
        return (
          <input
            type={f.type || 'text'}
            min={f.type === 'number' ? 0 : undefined}
            value={value}
            onChange={(e) => set(f.name, e.target.value)}
            placeholder={f.placeholder}
            disabled={isEdit && f.name === 'employee_id'}
            className={inputClass}
          />
        );
    }
  };

  const percent = Math.round(((step + 1) / steps.length) * 100);
  const current = steps[step];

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
      <div className="flex items-center justify-between gap-3 mt-3">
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
        <Link href="/hr/people/employees" className="px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">← Back to employees</Link>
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
        <div className="flex justify-between text-xs text-gray-600 mt-3">
          <span>Step {step + 1} of {steps.length}</span>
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
              {s.title}
            </button>
          ))}
        </div>

        {error && <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

        {reviewing ? (
          <div className="mt-4 border-t border-gray-100 pt-4 space-y-4">
            <h2 className="text-base font-semibold text-gray-900">Review Employee</h2>
            {steps.map((s, i) => (
              <div key={s.title}>
                <div className="flex justify-between">
                  <h3 className="text-sm font-semibold text-gray-800">{s.title}</h3>
                  <button onClick={() => go(i)} className="text-xs text-indigo-700 hover:underline">Edit</button>
                </div>
                <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-2 mt-1">
                  {(s.title === 'Documents'
                    ? Object.entries(files).map(([type, file]) => [type, file.name])
                    : fieldsOf(s).map((f) => [f.label, display(f)])
                  )
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label} className="text-xs">
                        <dt className="text-gray-400">{label}</dt>
                        <dd className="text-gray-800 break-words">{value}</dd>
                      </div>
                    ))}
                </dl>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 border-t border-gray-100 pt-4">
            <h2 className="text-base font-semibold text-gray-900">{step + 1}. {current.title}</h2>
            <p className="text-xs text-gray-500 mb-3">{current.hint}</p>

            {step === 0 && (
              <label className="flex items-center gap-4 mb-4 cursor-pointer">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="" className="w-16 h-16 rounded-full object-cover" />
                ) : (
                  <span className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-2xl">👤</span>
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

            {current.groups.map((g, gi) => (
              <div key={g.title || gi} className={gi > 0 ? 'mt-5 pt-4 border-t border-gray-100' : ''}>
                {g.title && <h3 className="text-sm font-semibold text-gray-900 mb-2">{g.title}</h3>}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  {g.fields.map((f) =>
                    f.type === 'check' ? (
                      <label key={f.name} className="col-span-full flex items-center gap-2 text-sm text-gray-800">
                        <input type="checkbox" className="accent-indigo-600" checked={v[f.name] === 'yes'} onChange={(e) => set(f.name, e.target.checked ? 'yes' : '')} />
                        {f.label}
                      </label>
                    ) : (
                      <div key={f.name} className={f.full ? 'col-span-full' : ''}>
                        <label className="block text-xs text-gray-600 mb-1">
                          {f.label}
                          {f.required && ' *'}
                        </label>
                        {control(f)}
                      </div>
                    )
                  )}
                </div>
              </div>
            ))}

            {current.title === 'Organization' && v.company_id && departments.length === 0 && (
              <p className="text-xs text-amber-700 mt-3">
                This company has no departments yet.{' '}
                <Link href="/settings/organization/departments" className="underline">Create one</Link> before adding the employee.
              </p>
            )}

            {current.title === 'Documents' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {DOCUMENTS.map(([name, note]) => (
                  <label key={name} className="flex items-center justify-between gap-3 border border-gray-200 rounded-lg px-3 py-2 cursor-pointer hover:bg-gray-50">
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-gray-800">{name}</span>
                      <span className="block text-xs text-gray-500 truncate">{files[name]?.name || note}</span>
                    </span>
                    <span className="px-3 py-1 rounded-full bg-gray-100 text-xs font-semibold">{files[name] ? 'Change' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="application/pdf,image/png,image/jpeg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) return setError(`${name} is larger than 5 MB`);
                        setError('');
                        setFiles((old) => ({ ...old, [name]: file }));
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="sticky bottom-0 z-20 -mx-5 px-5 py-3 mt-5 bg-white/95 backdrop-blur border-t border-gray-200 rounded-b-2xl flex justify-between">
          <button
            onClick={() => (reviewing ? setReviewing(false) : go(step - 1))}
            disabled={!reviewing && step === 0}
            className="px-5 py-2 rounded-full border border-gray-300 text-sm font-semibold text-gray-700 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            onClick={reviewing ? create : next}
            disabled={saving}
            className="px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {reviewing ? (saving ? (isEdit ? 'Saving...' : 'Creating...') : isEdit ? 'Save Changes' : 'Create Employee') : step === steps.length - 1 ? 'Review Employee' : 'Save & Continue →'}
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
