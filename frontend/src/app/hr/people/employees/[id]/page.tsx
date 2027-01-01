'use client';

import DefaultAvatar from '@/components/DefaultAvatar';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ActionIcon } from '@/components/ActionButtons';
import { PageLoader } from '@/components/PageLoader';
import { ToastContainer, takeFlashToast, useToast } from '@/components/Toast';
import { apiClient, getErrorMessage } from '@/lib/api';
import { canEditEmployees, useAuthStore } from '@/stores/authStore';
import { useOwnFieldAccess } from '@/lib/fieldAccess';
import { sameTitle, useStepIcons } from '@/lib/stepIcons';
import { CatalogCategory, CatalogField, COLUMN_FOR, isMandatory, sectionRows } from '../new/form-fields';
import { ACCESS_GROUPS, optionLabel, toThumbnail } from '../new/form-shared';
import { Draft, EditField, changesFrom, savedValue, useCompanyChoices } from './edit-fields';
import { FieldIcon, hasFieldIcon } from '../new/field-icons';
import RecordSection, { Entry, OLD_FIELDS, OLD_KEYS, PERSONAL_KEYS, RecordKey, SECTION_KEYS, VIEW_KEYS, currentIndex, currentPayFields, readRecords } from '../new/record-sections';
import TabMenu from './tab-menu';
import Documents from './documents';
import Training, { FORM_FIELDS as TRAINING_FIELDS, readTrainings, trainingDetails } from './training';
import EmergencyContacts, { FORM_FIELDS as CONTACT_FIELDS, contactDetails, readContacts } from './emergency-contacts';

type Row = Record<string, any>;

// What choosing an employment status sets on the employee. A choice added by the user changes neither.
const STATUS_OF: Record<string, string> = { Contractor: 'ACTIVE', 'Full-Time': 'ACTIVE', 'Part-Time': 'ACTIVE', Furloughed: 'ON_LEAVE', Terminated: 'TERMINATED' };
const TYPE_OF: Record<string, string> = { Contractor: 'CONTRACT', 'Full-Time': 'FULL_TIME', 'Part-Time': 'PART_TIME' };

// The order of the sections on the Job tab; any others follow.
const JOB_ORDER = ['job', 'employment status', 'job information', 'compensation', 'potential bonus', 'bonus', 'commission', 'equity', 'uk: shift differential allowance'];
// Job fields that the Employment Status and Job Information tables show.
const IN_JOB_TABLES = ['employment_status', 'job_title', 'reports_to_id', 'company_id', 'department_id', 'division_id', 'location'];

// Pay, benefits and performance plans are shown to the superuser only.
const isPrivate = (category: string, section: string) =>
  category === 'Benefits' || category === 'PIP' || (category === 'Job' && !['Job', 'Employment Status', 'Job Information'].includes(section));

const day = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '';
const words = (v?: string | null) => (v ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ') : '');
const fullName = (e: Row) => [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(' ');

/** Whole years, months and days from a date until today. */
function since(iso: string) {
  const from = new Date(iso.slice(0, 10) + 'T00:00:00');
  const to = new Date();
  if (from > to) return null;
  let y = to.getFullYear() - from.getFullYear();
  let m = to.getMonth() - from.getMonth();
  let d = to.getDate() - from.getDate();
  if (d < 0) {
    m -= 1;
    d += new Date(to.getFullYear(), to.getMonth(), 0).getDate();
  }
  if (m < 0) {
    y -= 1;
    m += 12;
  }
  return { y, m, d: Math.max(d, 0) };
}

function webLink(value: string, site: string) {
  if (/^https?:\/\//i.test(value)) return value;
  return value.includes(site) ? `https://${value.replace(/^\/+/, '')}` : `https://${site}/${encodeURIComponent(value.replace(/^@/, ''))}`;
}

const ICONS = {
  work: 'M5 21V4h10v17M15 9h4v12M3 21h18M8 8h1M11 8h1M8 12h1M11 12h1M8 16h1M11 16h1',
  mobile: 'M7 3h10v18H7zM11 18h2',
  email: 'M3 6h18v12H3zM3 7l9 7 9-7',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  pin: 'M12 21s7-6.2 7-11.5a7 7 0 10-14 0C5 14.800 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  job: 'M14.5 6.5a4 4 0 015-5L17 4l3 3 2.500-2.500a4 4 0 01-5 5L8 19a2.100 2.100 0 01-3-3z',
  department: 'M12 11a3 3 0 100-6 3 3 0 000 6zM6 19c0-3 2.5-5 6-5s6 2 6 5M5 11a2 2 0 100-4M19 11a2 2 0 110-4',
  region: 'M9 3h6v5H9zM3 16h5v5H3zM16 16h5v5h-5zM12 8v4M5.500 16v-4h13v4',
  number: 'M9 3L7 21M17 3l-2 18M4 8h17M3 16h17',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  person: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 12a3 3 0 100-6 3 3 0 000 6zM6.5 18c1-2.5 3-3.5 5.5-3.5s4.5 1 5.5 3.5',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
};

// Solid brand marks for the social links.
const BRANDS = {
  LinkedIn: 'M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zm2 7v8h2.700v-8zm1.350-4a1.550 1.550 0 100 3.100 1.550 1.550 0 000-3.100zM11 10v8h2.700v-4.200c0-1.100.500-1.800 1.400-1.800s1.200.700 1.200 1.800V18H19v-4.800c0-2.300-1.200-3.400-2.900-3.400a2.600 2.600 0 00-2.400 1.300V10z',
  Twitter: 'M22 5.900a8 8 0 01-2.400.700 4 4 0 001.800-2.300 8 8 0 01-2.600 1 4.100 4.100 0 00-7 3.700A11.600 11.600 0 013.400 4.700a4.100 4.100 0 001.300 5.500 4 4 0 01-1.900-.500 4.100 4.100 0 003.300 4 4 4 0 01-1.800.100 4.100 4.100 0 003.800 2.800A8.200 8.200 0 012 18.300 11.600 11.600 0 008.300 20c7.500 0 11.700-6.300 11.700-11.700v-.500A8 8 0 0022 5.900z',
  Facebook: 'M12 2a10 10 0 00-1.600 19.900v-7H7.900V12h2.500V9.800c0-2.500 1.500-3.900 3.800-3.900 1.100 0 2.200.200 2.200.200v2.500h-1.300c-1.200 0-1.600.800-1.600 1.600V12h2.800l-.500 2.900h-2.300v7A10 10 0 0012 2z',
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 text-gray-500" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** One line of the left column. Nothing is shown when there is no value. */
function Item({ icon, label, children }: { icon: keyof typeof ICONS; label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="flex items-start gap-2.5" title={label}>
      <Icon name={icon} />
      <span className="min-w-0 break-words">
        <span className="sr-only">{label}: </span>
        {children}
      </span>
    </div>
  );
}

// Basic Information: which fields share a line, and how wide each box is.
const BASIC_LINES: [string, string][][] = [
  [['employee_id', 'sm:w-40'], ['personal_status', 'sm:w-64']],
  [['first_name', 'sm:w-40'], ['middle_name', 'sm:w-40'], ['last_name', 'sm:w-40'], ['preferred_name', 'sm:w-40']],
  [['birth_date', 'sm:w-60']],
  [['nin', 'sm:w-64']],
  [['gender', 'sm:w-48'], ['marital_status', 'sm:w-60']],
  [['shirt_size', 'sm:w-64']],
];

function basicRows(fields: CatalogField[]) {
  if (!fields.some((f) => f.key === 'first_name')) return null;
  const known = BASIC_LINES.flat().map(([key]) => key);
  const rows = BASIC_LINES.map((line) => line.flatMap(([key, width]) => fields.filter((f) => f.key === key).map((field) => ({ field, width: `w-full ${width}` }))));
  // Fields added to the section later follow, side by side.
  const rest = fields.filter((f) => !known.includes(f.key)).map((field) => ({ field, width: 'w-full sm:w-64' }));
  return [...rows, rest].filter((row) => row.length);
}

function Field({
  label,
  value,
  href,
  wide,
  icon = '',
  kind,
  note,
}: {
  label: string;
  value?: string | null;
  href?: string;
  wide?: boolean;
  icon?: string;
  kind?: string;
  note?: string;
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <p className="text-sm text-gray-900 mb-1">{label}</p>
      <div className="flex items-center gap-3">
        <div className="relative flex-1 min-w-0 flex items-stretch min-h-[46px] rounded-xl border border-gray-400 bg-white shadow-sm text-sm text-gray-800">
          <FieldIcon name={icon} />
          <div className={`flex-1 min-w-0 py-3 pr-4 break-words ${hasFieldIcon(icon) ? 'pl-10' : 'pl-4'}`}>
            {href && value ? (
              <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-indigo-700 hover:underline">
                {value}
              </a>
            ) : (
              value || ''
            )}
          </div>
          {(kind === 'date' || kind === 'select') && (
            <span aria-hidden="true" className="my-2 w-11 shrink-0 border-l border-gray-300 flex items-center justify-center text-gray-500">
              {kind === 'date' ? <Icon name="calendar" /> : '▾'}
            </span>
          )}
        </div>
        {note && <span className="text-xs text-gray-500 whitespace-nowrap">{note}</span>}
      </div>
    </div>
  );
}

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  const iconFor = useStepIcons();
  return (
    <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      {title && (
        <h3 className="flex items-center gap-3 text-lg font-bold text-indigo-800 mb-4">
          <span aria-hidden className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-xl shrink-0 empty:hidden">{iconFor(title)}</span>
          {title}
        </h3>
      )}
      {children}
    </section>
  );
}

// The tab for access fields, which are not part of the catalog. Shown only while editing.
const ACCESS_TAB = 'System Access';
// Columns that must always hold a value.
const NEVER_BLANK = ['first_name', 'last_name', 'hire_date', 'job_title', 'company_id', 'employment_status'];

const grid = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4';

export default function ViewEmployeePage() {
  const { id } = useParams<{ id: string }>();
  const isSuperuser = useAuthStore((s) => !!s.user?.roles?.includes('Admin'));
  const canEdit = useAuthStore((s) => canEditEmployees(s.user, id));
  const own = useOwnFieldAccess(id);
  const [employee, setEmployee] = useState<Row | null>(null);
  const [everyone, setEveryone] = useState<Row[]>([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Personal');
  const menus = useAuthStore((s) => s.user?.menus);
  const { toasts, addToast, removeToast } = useToast();
  // Saving your own record returns here; show its confirmation.
  useEffect(() => {
    const message = takeFlashToast();
    if (message) addToast(message, 'success');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const iconFor = useStepIcons();
  // A slim bar with the name and tabs takes over once the header has scrolled under the top bar.
  const [header, setHeader] = useState<HTMLElement | null>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!header) return;
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 72), {
      rootMargin: '-72px 0px 0px 0px',
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, [header]);
  // The same sections and fields as the Add Employee form.
  const [catalog, setCatalog] = useState<CatalogCategory[] | null>(null);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    apiClient
      .getAddEmployeeFormCatalog()
      .then((r) => setCatalog(r.data))
      .catch((e) => setCatalogError(getErrorMessage(e, 'Failed to load the form fields')));
  }, []);

  const [places, setPlaces] = useState<Row[]>([]);
  const [departments, setDepartments] = useState<Row[]>([]);
  const [divisions, setDivisions] = useState<Row[]>([]);
  const organizationId = employee?.company?.organization_id;
  useEffect(() => {
    if (!organizationId) return;
    // Without access to locations the column shows the location name only.
    apiClient.getLocations(organizationId).then((r) => setPlaces(r.data)).catch(() => setPlaces([]));
    apiClient.getOrgDepartments(organizationId).then((r) => setDepartments(r.data)).catch(() => setDepartments([]));
    apiClient.getDivisions(organizationId).then((r) => setDivisions(r.data)).catch(() => setDivisions([]));
  }, [organizationId]);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setEmployee(null);
    setError('');
    apiClient
      .getEmployee(id)
      .then((r) => setEmployee(r.data))
      .catch((e) => setError(getErrorMessage(e, 'Failed to load the employee')));
  }, [id]);

  useEffect(() => {
    apiClient
      .getEmployees()
      .then((r) => setEveryone([...r.data].sort((a: Row, b: Row) => fullName(a).localeCompare(fullName(b)))))
      .catch(() => setEveryone([]));
  }, []);

  // No way back to a list their access level does not include.
  // Edit mode: the same page, with its boxes turned into inputs.
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>({});
  const [photo, setPhoto] = useState('');
  const [schooling, setSchooling] = useState<Entry[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const mayEdit = canEdit || (own.self && own.hasEdit);
  const companyChoices = useCompanyChoices(draft.company_id ?? employee?.company_id, editing);
  const openEditor = (on: boolean) => {
    setDraft({});
    setPhoto('');
    setSchooling(null);
    setSaveError('');
    setEditing(on);
  };
  useEffect(() => openEditor(false), [id]);
  // The Edit button of the list comes here with ?edit=1.
  useEffect(() => {
    if (employee?.id !== id || !mayEdit || new URLSearchParams(window.location.search).get('edit') !== '1') return;
    openEditor(true);
    window.history.replaceState(null, '', window.location.pathname);
  }, [employee?.id, id, mayEdit]);

  const back = menus && !menus['/hr/people/employees'] ? null : (
    <Link href="/hr/people/employees" className="inline-block px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700">
      ← Back to People
    </Link>
  );
  if (error) {
    return (
      <div className="p-6 space-y-3">
        <p className="text-sm text-red-700">{error}</p>
        {back}
      </div>
    );
  }
  // While moving to the previous or next person, the old record is not shown under the new address.
  if (!employee || employee.id !== id) return <PageLoader />;

  const e = employee;
  let details: Row = {};
  try {
    details = e.details ? JSON.parse(e.details) : {};
  } catch {
    details = {};
  }
  const person = { name: fullName(e), title: e.job_title, photo: e.profile_photo_url };
  const saveRecords = async (key: RecordKey, rows: Entry[]) => {
    const next: Row = { ...details, [key]: rows };
    // The list replaces the old plain fields.
    Object.values(OLD_FIELDS[key]).forEach((field) => delete next[field]);
    if (key === 'compensation') Object.assign(next, currentPayFields(rows));
    // The entry now in force also sets the employee's own record.
    const changes: Row = {};
    const now = rows[currentIndex(rows)];
    if (now && key === 'status_history') {
      // Only a newly chosen status changes the record, so editing a comment leaves it alone.
      const before = records.status_history[currentIndex(records.status_history)]?.status;
      if (now.status && now.status !== before) {
        const status = STATUS_OF[now.status];
        const type = TYPE_OF[now.status];
        if (status && status !== e.employment_status) changes.employment_status = status;
        if (type && type !== e.employment_type) changes.employment_type = type;
      }
      next.employment_status_comment = now.comment || '';
    }
    if (now && key === 'job_history') {
      const columns = [['job_title', 'job_title'], ['location', 'work_location'], ['department_id', 'department_id'], ['manager_id', 'reporting_to_id']];
      for (const [entry, column] of columns) if (now[entry] && now[entry] !== e[column]) changes[column] = now[entry];
      if (now.division_id) next.division_id = now.division_id;
      next.job_information_teams = now.teams || '';
    }
    await apiClient.updateEmployee(e.id, { ...changes, details: next });
    if (Object.keys(changes).length) setEmployee((await apiClient.getEmployee(e.id)).data);
    else setEmployee({ ...e, details: JSON.stringify(next) });
  };
  // The histories, with the row in force always agreeing with the record itself.
  const records = readRecords(details);
  const live = (list: Entry[], values: Entry): Entry[] => {
    const known = Object.fromEntries(Object.entries(values).filter(([, value]) => value));
    if (!list.length) return [{ effective_date: e.joined_date?.slice(0, 10) || '', ...known }];
    const at = currentIndex(list);
    return list.map((row, i) => (i === at ? { ...row, ...known } : row));
  };
  // The status shown for the entry in force, unless the record has since been changed elsewhere.
  const stored = records.status_history[currentIndex(records.status_history)]?.status;
  const fromRecord =
    e.employment_status !== 'ACTIVE'
      ? e.employment_status === 'TERMINATED'
        ? 'Terminated'
        : words(e.employment_status)
      : { CONTRACT: 'Contractor', PART_TIME: 'Part-Time', FULL_TIME: 'Full-Time', PERMANENT: 'Full-Time' }[e.employment_type as string] || words(e.employment_type);
  const outdated = !stored || /^[A-Z_]+$/.test(stored) || (STATUS_OF[stored] && STATUS_OF[stored] !== e.employment_status);
  records.status_history = live(records.status_history, {
    status: outdated ? fromRecord : stored,
    comment: details.employment_status_comment,
  });
  records.job_history = live(records.job_history, {
    job_title: e.job_title,
    location: e.work_location,
    department_id: e.department_id,
    division_id: details.division_id || e.department?.division_id,
    manager_id: e.reporting_to_id,
    teams: details.job_information_teams,
  });
  const named_ = (list: Row[]) => list.map((x) => ({ value: x.id, label: x.name }));
  const choices = {
    location: Array.from(new Set([...places.map((x) => x.name), ...records.job_history.map((x) => x.location)].filter(Boolean))).map((x) => ({ value: x, label: x })),
    division_id: named_(divisions),
    department_id: named_(departments),
    manager_id: everyone.filter((x) => x.id !== e.id).map((x) => ({ value: x.id, label: `${x.first_name} ${x.last_name}` })),
  };
  const links = { manager_id: (value: string) => `/hr/people/employees/${value}` };
  const index = everyone.findIndex((x) => x.id === id);
  const manager = e.reporting_manager;
  const reports: Row[] = e.direct_reports || [];
  const email = e.office_email || e.email;
  const workPhone = [e.office_phone, details.work_extension && `x ${details.work_extension}`].filter(Boolean).join(' ');
  const tenure = e.joined_date ? since(e.joined_date) : null;
  const age = e.date_of_birth ? since(e.date_of_birth)?.y : undefined;
  // Values the record shows by name rather than by id.
  const named: Row = {
    company_id: e.company?.name,
    department_id: e.department?.name,
    division_id: everyone[index]?.department?.division?.name,
    reports_to_id: manager ? `${manager.first_name} ${manager.last_name}` : '',
    work_email: email,
  };
  const valueOf = (f: CatalogField): string => {
    if (f.key in named) return named[f.key] || '';
    const column = COLUMN_FOR[f.key];
    let value = column ? e[column] : details[f.key === 'work_phone_ext' ? 'work_extension' : f.key];
    if (f.key === 'nin') value = value || e.id_number;
    if (f.key === 'personal_status') value = value || words(e.employment_status);
    if (value === null || value === undefined || value === '') return '';
    if (f.field_type === 'date') return day(String(value));
    return f.key === 'employment_status' ? words(String(value)) : String(value);
  };
  const linkFor = (f: CatalogField, value: string) => {
    if (!value) return undefined;
    if (f.field_type === 'email') return `mailto:${encodeURIComponent(value)}`;
    if (f.key === 'linkedin_url') return webLink(value, 'linkedin.com');
    if (f.key === 'twitter_feed') return webLink(value, 'twitter.com');
    if (f.key === 'social_links_facebook_url') return webLink(value, 'facebook.com');
    return undefined;
  };

  const categories = (catalog || [])
    .map((c) => ({
      name: c.name,
      sections: c.subcategories
        .filter((section) => isSuperuser || !isPrivate(c.name, section.name))
        .map((section) => ({ ...section, fields: section.fields.filter((f) => f.field_type !== 'file') }))
        .filter((section) => section.fields.length)
        .sort((a, b) => {
          const rank = (name: string) => (c.name === 'Job' && JOB_ORDER.includes(name.trim().toLowerCase()) ? JOB_ORDER.indexOf(name.trim().toLowerCase()) : JOB_ORDER.length);
          return rank(a.name) - rank(b.name);
        }),
    }))
    .filter((c) => c.sections.length);
  const tabs = [...categories.map((c) => c.name), 'Documents', ...(editing && canEdit ? [ACCESS_TAB] : [])];
  const current = tabs.includes(tab) ? tab : tabs[0];
  const step = 'px-2 hover:underline';

  const place =
    places.find((l) => l.name === e.work_location && l.company_id === e.company_id) || places.find((l) => l.name === e.work_location);
  let localTime = '';
  if (place?.time_zone) {
    try {
      localTime = `${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: place.time_zone })} local time`;
    } catch {
      localTime = '';
    }
  }
  const editable = (key: string) => editing && key !== 'employee_id' && (own.self ? !own.locked(key) : canEdit);
  // A list with "Add" buttons follows the access level as a whole: Edit on all of its fields.
  const mayChangeList = (fields: Record<string, string>) => canEdit || (own.self && Object.values(fields).every((key) => !own.locked(key)));
  const maySeeList = (fields: Record<string, string>) => !own.self || Object.values(fields).some((key) => !own.hidden(key));
  const typed = (key: string) => draft[key] ?? savedValue(e, details, key);
  const type = (key: string, value: string) => {
    setSaveError('');
    setDraft((old) => ({
      ...old,
      [key]: value,
      // These belong to the company, so another company clears them.
      ...(key === 'company_id' ? { department_id: '', division_id: '', location: '' } : {}),
    }));
  };
  const choicesFor = (f: CatalogField) => {
    if (f.key === 'reports_to_id') return everyone.filter((x) => x.id !== e.id).map((x) => ({ value: x.id, label: `${x.first_name} ${x.last_name} (${x.employee_id})` }));
    return companyChoices[f.key] || f.options.map((o) => ({ value: o, label: f.key === 'employment_status' ? optionLabel(o) : o }));
  };
  const field = (f: CatalogField) => {
    const value = valueOf(f);
    const unit = f.key === 'potential_bonus_annual_percentage' ? '%' : f.key === 'potential_bonus_annual_amount' ? 'NPR' : undefined;
    if (editable(f.key)) {
      return (
        <EditField
          key={f.id}
          field={{ name: f.key, label: f.label, type: companyChoices[f.key] ? 'select' : f.field_type, required: f.required, options: choicesFor(f) }}
          value={typed(f.key)}
          onChange={(x) => type(f.key, x)}
          note={unit}
        />
      );
    }
    const shown = (
      <Field
        key={f.id}
        icon={f.key}
        label={f.required ? `${f.label}*` : f.label}
        value={value}
        href={linkFor(f, value)}
        wide={f.field_type === 'area'}
        kind={f.field_type}
        note={f.key === 'birth_date' && value && age !== undefined ? `Age: ${age}` : unit}
      />
    );
    return editing ? <div key={f.id} className="opacity-60">{shown}</div> : shown;
  };

  /** The first changed field that cannot be saved as typed, with the tab it is on. */
  const problem = (): { tab: string; message: string } | null => {
    const fields = [
      ...categories.flatMap((c) => c.sections.flatMap((s) => s.fields.map((f) => ({ tab: c.name, key: f.key, label: f.label, email: f.field_type === 'email', needed: isMandatory(f) || NEVER_BLANK.includes(f.key) })))),
      ...ACCESS_GROUPS.flatMap((g) => g.fields.map((f) => ({ tab: ACCESS_TAB, key: f.name, label: f.label, email: f.type === 'email', needed: !!f.required }))),
    ];
    for (const f of fields) {
      if (!(f.key in draft) || draft[f.key].trim() === savedValue(e, details, f.key)) continue;
      const value = draft[f.key].trim();
      if (!value && f.needed) return { tab: f.tab, message: `${f.label} is required` };
      if (value && f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return { tab: f.tab, message: `${f.label} is not a valid email` };
    }
    return null;
  };

  const save = async () => {
    const bad = problem();
    if (bad) {
      setTab(bad.tab);
      setSaveError(bad.message);
      window.scrollTo({ top: 0 });
      return;
    }
    const { changes, details: changedDetails } = changesFrom(e, details, draft);
    let nextDetails = changedDetails;
    if (schooling) {
      nextDetails = { ...(nextDetails || details), education: schooling.filter((row) => Object.values(row).some((x) => String(x).trim())) };
      // The list replaces the old plain fields.
      Object.values(OLD_FIELDS.education).forEach((key) => delete nextDetails![key]);
    }
    // The main email follows the work email, then the home email.
    if (canEdit && ('office_email' in changes || 'personal_email' in changes)) {
      const office = 'office_email' in changes ? changes.office_email : e.office_email;
      const personal = 'personal_email' in changes ? changes.personal_email : e.personal_email;
      if (office || personal) changes.email = office || personal;
    }
    if (photo) changes.profile_photo_url = photo;
    if (nextDetails) changes.details = nextDetails;
    if (!Object.keys(changes).length) return openEditor(false);
    setSaving(true);
    setSaveError('');
    try {
      await apiClient.updateEmployee(e.id, changes);
      setEmployee((await apiClient.getEmployee(e.id)).data);
      openEditor(false);
      addToast('Employee updated successfully', 'success');
      apiClient
        .getEmployees()
        .then((r) => setEveryone([...r.data].sort((a: Row, b: Row) => fullName(a).localeCompare(fullName(b)))))
        .catch(() => {});
    } catch (err) {
      setSaveError(getErrorMessage(err, 'Failed to save the changes'));
      window.scrollTo({ top: 0 });
    } finally {
      setSaving(false);
    }
  };
  const actions = editing ? (
    <div className="flex items-center gap-2 shrink-0">
      <button type="button" disabled={saving} onClick={() => openEditor(false)} className="px-5 py-2 rounded-full border border-white/60 text-white text-sm font-semibold hover:bg-white/10 disabled:opacity-60">
        Cancel
      </button>
      <button type="button" disabled={saving} onClick={save} className="px-5 py-2 rounded-full bg-white text-indigo-800 text-sm font-semibold disabled:opacity-60">
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </div>
  ) : mayEdit ? (
    <button type="button" onClick={() => openEditor(true)} className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white text-indigo-800 text-sm font-semibold shrink-0">
      <ActionIcon kind="edit" />
      Edit
    </button>
  ) : null;
  const picture = photo || e.profile_photo_url;

  const socials = (
    [
      ['LinkedIn', details.linkedin_url, 'linkedin.com'],
      ['Twitter', details.twitter_feed, 'twitter.com'],
      ['Facebook', details.social_links_facebook_url, 'facebook.com'],
    ] as const
  ).filter(([, value]) => value);
  const managerPhoto = everyone.find((x) => x.id === manager?.id)?.profile_photo_url;
  const section = 'pt-5 border-t border-gray-200 space-y-3';
  const heading = 'text-sm font-bold text-gray-900';

  return (
    <div className="px-4 py-3">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="mb-3 flex justify-end">{back}</div>

      {/* Takes no height of its own, so showing the bar does not move the page. 72px is the top bar. */}
      <div className="sticky top-[72px] z-20 h-0">
        {stuck && (
          <div className="header-banner absolute inset-x-0 top-2 flex items-center gap-4 rounded-2xl px-4 py-2.5 text-white shadow-lg">
            {e.profile_photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img data-photo src={e.profile_photo_url} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0 bg-white" />
            ) : (
              <DefaultAvatar className="w-11 h-11 rounded-xl">
                <span data-photo className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0">
                  {`${e.first_name?.[0] || ''}${e.last_name?.[0] || ''}`.toUpperCase()}
                </span>
              </DefaultAvatar>
            )}
            <span className="text-lg font-bold truncate max-w-[16rem] shrink-0">{fullName(e)}</span>
            <div className="flex-1 min-w-0">
              <TabMenu
                tabs={tabs}
                current={current}
                onSelect={(t) => {
                  setTab(t);
                  document.getElementById('record-content')?.scrollIntoView();
                }}
                tabClass={(active) => `px-4 py-2 rounded-xl text-sm font-semibold ${active ? 'bg-white text-indigo-800' : 'text-white hover:bg-white/10'}`}
              />
            </div>
            {editing && actions}
          </div>
        )}
      </div>

      <header ref={setHeader} className="header-banner rounded-2xl text-white">
        <div className="flex justify-end items-center px-4 pt-3 text-xs font-semibold min-h-[28px]">
          {/* Moving to another person would drop what has been typed. */}
          {index >= 0 && !editing && (
            <>
              <span className="mr-2">
                {index + 1} of {everyone.length}
              </span>
              {index > 0 && (
                <Link href={`/hr/people/employees/${everyone[index - 1].id}`} className={step}>
                  ‹ Previous
                </Link>
              )}
              {index < everyone.length - 1 && (
                <Link href={`/hr/people/employees/${everyone[index + 1].id}`} className={step}>
                  Next ›
                </Link>
              )}
            </>
          )}
        </div>
        <div className="md:pl-64 px-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold">{fullName(e)}</h1>
            <p className="text-sm opacity-90">{e.job_title}</p>
          </div>
          {actions}
        </div>
        <div className="md:pl-64 px-5 mt-5">
          <TabMenu
            tabs={tabs}
            current={current}
            onSelect={setTab}
            icon={iconFor}
            tabClass={(active) => `px-4 py-2.5 rounded-t-lg text-sm font-semibold ${active ? 'bg-[#f4f6fb] text-indigo-800' : 'text-white hover:bg-white/10'}`}
          />
        </div>
      </header>

      <div className="flex flex-col md:flex-row gap-6">
        <aside className="md:w-60 md:pl-3 shrink-0 text-xs text-gray-700 space-y-6">
          <div className="md:-mt-28">
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img data-photo src={picture} alt="" className="w-48 h-48 rounded-2xl object-cover shadow-md bg-white" />
            ) : (
              <DefaultAvatar className="w-48 h-48 rounded-2xl shadow-md">
                <div data-photo className="w-48 h-48 rounded-2xl shadow-md bg-indigo-100 text-indigo-700 text-5xl font-bold flex items-center justify-center">
                  {`${e.first_name?.[0] || ''}${e.last_name?.[0] || ''}`.toUpperCase()}
                </div>
              </DefaultAvatar>
            )}
            {editing && canEdit && (
              <label className="mt-2 w-48 block text-center cursor-pointer px-4 py-2 rounded-full border border-indigo-400 bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50">
                Change photo
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) toThumbnail(file).then(setPhoto).catch((err) => setSaveError(err.message));
                  }}
                />
              </label>
            )}
          </div>
          <div className="space-y-3.5 pt-2">
            <h2 className={heading}>Vitals</h2>
            <Item icon="work" label="Work phone">{workPhone}</Item>
            <Item icon="mobile" label="Mobile">{e.mobile}</Item>
            <Item icon="email" label="Email">
              {email && <a href={`mailto:${encodeURIComponent(email)}`} className="break-all hover:underline">{email}</a>}
            </Item>
            {socials.length > 0 && (
              <div className="flex gap-3">
                {socials.map(([name, value, site]) => (
                  <a key={name} href={webLink(String(value), site)} target="_blank" rel="noopener noreferrer" title={name} aria-label={name} className="text-gray-600 hover:text-indigo-700">
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
                      <path d={BRANDS[name]} />
                    </svg>
                  </a>
                ))}
              </div>
            )}
            <Item icon="clock" label="Local time">{localTime}</Item>
            <Item icon="pin" label="Location">{[place?.city, place?.country].filter(Boolean).join(', ') || e.work_location}</Item>
            <Item icon="job" label="Job title">
              {e.job_title && (
                <>
                  {e.job_title}
                  <span className="block text-gray-500">{words(e.employment_type)}</span>
                </>
              )}
            </Item>
            <Item icon="department" label="Department">{e.department?.name}</Item>
            <Item icon="region" label={place?.geo_zone ? 'Region' : 'Company'}>{place?.geo_zone || e.company?.name}</Item>
            <Item icon="number" label="Employee number">{e.employee_id}</Item>
          </div>
          <div className={section}>
            <h2 className={heading}>Hire Date</h2>
            <Item icon="calendar" label="Hire date">
              {day(e.joined_date)}
              <span className="block text-gray-500">{tenure ? `${tenure.y}y - ${tenure.m}m - ${tenure.d}d` : 'Not started yet'}</span>
            </Item>
          </div>
          <div className={section}>
            <h2 className={heading}>Manager</h2>
            {manager ? (
              <Link href={`/hr/people/employees/${manager.id}`} className="flex items-center gap-2.5 hover:underline">
                {managerPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={managerPhoto} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                ) : (
                  <span className="w-10 h-10 rounded-lg bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0">
                    {`${manager.first_name?.[0] || ''}${manager.last_name?.[0] || ''}`.toUpperCase()}
                  </span>
                )}
                <span className="min-w-0">
                  {manager.first_name} {manager.last_name}
                  <span className="block text-gray-500">{manager.job_title}</span>
                </span>
              </Link>
            ) : (
              <p className="text-gray-500">Not assigned</p>
            )}
          </div>
          <div className={section}>
            <h2 className={heading}>Direct Reports</h2>
            {reports.length === 0 && <p className="text-gray-500">None</p>}
            {reports.map((r) => (
              <Link key={r.id} href={`/hr/people/employees/${r.id}`} className="flex items-center gap-2.5 hover:underline">
                <Icon name="person" />
                {r.first_name} {r.last_name}
              </Link>
            ))}
            <Link href={`/hr/people/employees?org=${e.id}`} className="flex items-center gap-2.5 pt-1 text-indigo-700 font-semibold hover:underline">
              <Icon name="external" />
              View in org chart
            </Link>
          </div>
        </aside>

        <div id="record-content" className="flex-1 min-w-0 space-y-4 mt-5 scroll-mt-40">
          <h2 className="text-xl font-bold text-indigo-800">
            <span aria-hidden className="mr-2 empty:hidden">{iconFor(current)}</span>
            {current === 'Emergency' ? 'Emergency Contact' : current}
          </h2>
          {saveError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{saveError}</p>}
          {editing && own.self && (
            <p className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">The highlighted boxes are the ones you can change. The others are view only.</p>
          )}
          {catalogError && <p className="text-sm text-red-700">{catalogError}</p>}
          {!catalog && !catalogError && <PageLoader />}

          {current === 'Training' && maySeeList(TRAINING_FIELDS) && (
            <Training
              key={e.id}
              entries={readTrainings(details)}
              canEdit={mayChangeList(TRAINING_FIELDS)}
              onSave={async (list) => {
                const next = trainingDetails(details, list);
                await apiClient.updateEmployee(e.id, { details: next });
                setEmployee({ ...e, details: JSON.stringify(next) });
              }}
            />
          )}
          {current === 'Emergency' && maySeeList(CONTACT_FIELDS) && (
            <EmergencyContacts
              key={e.id}
              contacts={readContacts(details)}
              canEdit={mayChangeList(CONTACT_FIELDS)}
              onSave={async (list) => {
                const next = contactDetails(details, list);
                await apiClient.updateEmployee(e.id, { details: next });
                setEmployee({ ...e, details: JSON.stringify(next) });
              }}
            />
          )}

          {categories
            .find(
              (c) =>
                c.name === current &&
                // These two have their own lists; their plain fields show only to a person allowed to change them.
                ((current !== 'Emergency' && current !== 'Training') || (own.self && c.sections.some((s) => s.fields.some((f) => editable(f.key)))))
            )
            ?.sections.map((raw) => {
              // A person's own record leaves out the fields their access level hides.
              const section = { ...raw, fields: raw.fields.filter((f) => !own.hidden(f.key)) };
              const name = section.name.trim().toLowerCase();
              const history = VIEW_KEYS[name];
              if (history) {
                return (
                  <RecordSection
                    key={`${e.id}-${history}`}
                    only={history}
                    records={records}
                    onSave={saveRecords}
                    canEdit={canEdit}
                    person={person}
                    choices={choices}
                    links={links}
                  />
                );
              }
              // The top block of the Job tab: the dates, the description and who reports to this person.
              if (current === 'Job' && name === 'job') {
                return (
                  <Card key={section.id}>
                    <div className={editing ? 'flex flex-wrap gap-4' : 'space-y-4'}>
                      {section.fields
                        .filter((f) => !IN_JOB_TABLES.includes(f.key) || editable(f.key))
                        .map((f) => (
                          <div key={f.id} className={`w-full ${f.field_type === 'area' ? 'sm:w-96' : editing ? 'sm:w-72' : 'sm:w-56'}`}>
                            {field(f)}
                          </div>
                        ))}
                      {reports.length > 0 && (
                        <div className="w-full">
                          <p className="text-sm text-gray-900 mb-1">Direct Reports</p>
                          {reports.map((x) => (
                            <Link key={x.id} href={`/hr/people/employees/${x.id}`} className="block text-sm text-indigo-700 hover:underline">
                              {x.first_name} {x.last_name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </Card>
                );
              }
              const only = SECTION_KEYS[name];
              if (only) {
                // Lists outside the Personal tab (pay, bonus and the like) are never edited on one's own record.
                const personal = PERSONAL_KEYS.includes(only);
                if (personal && !maySeeList(OLD_FIELDS[only])) return null;
                const others = section.fields.filter((f) => !OLD_KEYS.includes(f.key));
                return (
                  <RecordSection
                    key={`${e.id}-${only}`}
                    only={only}
                    records={readRecords(only === 'education' && schooling ? { education: schooling } : details)}
                    // While editing, education is saved with the rest of the page.
                    inForm={editing && only === 'education'}
                    onSave={editing && only === 'education' ? (_key, list) => setSchooling(list) : saveRecords}
                    canEdit={personal ? mayChangeList(OLD_FIELDS[only]) : canEdit}
                    person={person}
                    extra={others.length > 0 && <div className={grid}>{others.map(field)}</div>}
                  />
                );
              }
              const rows = basicRows(section.fields) || sectionRows(section.fields, (f) => f.key);
              return (
                <Card key={section.id} title={sameTitle(section.name, current) ? undefined : section.name}>
                  {rows ? (
                    <div className="space-y-4">
                      {rows.map((row) => (
                        <div key={row[0].field.id} className="flex flex-wrap gap-4">
                          {row.map((x) => (
                            <div key={x.field.id} className={x.width}>
                              {field(x.field)}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-4">
                      {section.fields.map((f) => (
                        <div key={f.id} className={`w-full ${f.field_type === 'area' ? 'sm:w-[35rem]' : 'sm:w-64'}`}>
                          {field(f)}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}

          {/* Cards the form has no subsection for. */}
          {current === 'Personal' &&
            catalog &&
            PERSONAL_KEYS.filter((k) => maySeeList(OLD_FIELDS[k]) && !categories.find((c) => c.name === current)?.sections.some((s) => SECTION_KEYS[s.name.trim().toLowerCase()] === k)).map((k) => (
              <RecordSection key={`${e.id}-${k}`} only={k} records={readRecords(details)} onSave={saveRecords} canEdit={mayChangeList(OLD_FIELDS[k])} person={person} />
            ))}

          {current === 'Job' && e.employment_history?.length > 0 && (
            <Card title="Employment History">
              {e.employment_history.map((h: Row) => (
                <p key={h.id} className="py-2 border-b border-gray-100 last:border-0 text-sm">
                  <span className="font-semibold">{h.job_title}</span>
                  <span className="text-gray-500">
                    {' '}
                    {day(h.start_date)} to {h.end_date ? day(h.end_date) : 'now'}
                  </span>
                </p>
              ))}
            </Card>
          )}

          {current === 'Emergency' && e.emergency_contacts?.length > 0 && (
            <Card title="Other Emergency Contacts">
              {e.emergency_contacts.map((c: Row) => (
                <div key={c.id} className={`${grid} mb-4 last:mb-0`}>
                  <Field label="Name" value={c.name} />
                  <Field label="Relationship" value={c.relationship} />
                  <Field label="Phone" value={c.phone} />
                </div>
              ))}
            </Card>
          )}

          {current === ACCESS_TAB && (
            <>
              <p className="text-sm text-gray-600">Records the intended account and permissions. It does not create or change the login itself.</p>
              {ACCESS_GROUPS.map((g, i) => (
                <Card key={g.title || i} title={g.title}>
                  <div className={g.fields[0].type === 'check' ? 'space-y-3' : grid}>
                    {g.fields.map((f) => (
                      <EditField key={f.name} field={f} value={typed(f.name)} onChange={(x) => type(f.name, x)} />
                    ))}
                  </div>
                </Card>
              ))}
            </>
          )}

          {current === 'Documents' && (
            <Documents
              key={e.id}
              employeeId={e.id}
              docs={e.documents || []}
              extraFolders={Array.isArray(details.document_folders) ? details.document_folders : []}
              canEdit={canEdit}
              onNewFolder={async (name) => {
                const next = { ...details, document_folders: [...(Array.isArray(details.document_folders) ? details.document_folders : []), name] };
                await apiClient.updateEmployee(e.id, { details: next });
                setEmployee({ ...e, details: JSON.stringify(next) });
              }}
              onUploaded={async () => setEmployee((await apiClient.getEmployee(e.id)).data)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
