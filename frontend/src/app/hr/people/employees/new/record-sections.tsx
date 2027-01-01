'use client';

import DefaultAvatar from '@/components/DefaultAvatar';
import { useEffect, useState } from 'react';
import ActionButtons from '@/components/ActionButtons';
import DatePicker from '@/components/DatePicker';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ToastContainer, useToast } from '@/components/Toast';
import { useStepIcons } from '@/lib/stepIcons';
import Clearable from '@/components/Clearable';
import SelectWithAdd from '@/components/SelectWithAdd';

/** Education, visa, driving licence and previous job entries. Each list is kept in the employee's details under these keys. */
export const RECORD_KEYS = ['education', 'visas', 'licenses', 'experience', 'compensation', 'status_history', 'job_history', 'bonus', 'commission', 'equity', 'shift'] as const;
export type RecordKey = (typeof RECORD_KEYS)[number];
export type Entry = Record<string, string>;
export type Records = Record<RecordKey, Entry[]>;

/** The form's subsections (by name in lower case) that are shown with these designs. */
export const SECTION_KEYS: Record<string, RecordKey> = { education: 'education', 'visa information': 'visas', 'drivers license details': 'licenses', 'previous work experience': 'experience', compensation: 'compensation', bonus: 'bonus', commission: 'commission', equity: 'equity', 'uk: shift differential allowance': 'shift' };
/** Histories shown on the record view only; the employee form keeps the ordinary fields that set the current values. */
export const VIEW_KEYS: Record<string, RecordKey> = { 'employment status': 'status_history', 'job information': 'job_history' };
/** Cards added to the Personal tab when the form has no subsection for them. Pay is left out: it is private and belongs to Job. */
export const PERSONAL_KEYS: RecordKey[] = ['education', 'visas', 'licenses', 'experience'];

/** The plain fields those subsections had: entry key -> field key. */
export const OLD_FIELDS: Record<RecordKey, Record<string, string>> = {
  education: {
    institution: 'education_college',
    degree: 'education_degree',
    major: 'education_major',
    gpa: 'education_gpa',
    start_date: 'education_start_date',
    end_date: 'education_end_date',
  },
  visas: {
    visa: 'visa_information_visa',
    country: 'visa_information_issuing_country',
    issued: 'visa_information_issued',
    expiration: 'visa_information_expiration',
    note: 'visa_information_note',
  },
  licenses: {
    number: 'drivers_license_details_license_no',
    issue_date: 'drivers_license_details_issue_date',
    expiry_date: 'drivers_license_details_expiry_date',
    code: 'drivers_license_details_code',
    vehicle_registration: 'drivers_license_details_vehicle_registration',
  },
  experience: {
    start_date: 'previous_work_experience_start_date',
    end_date: 'previous_work_experience_end_date',
    company: 'previous_work_experience_company',
    responsibilities: 'previous_work_experience_major_responsibilities',
  },
  compensation: {
    pay_schedule: 'pay_schedule',
    pay_type: 'pay_type',
    pay_rate: 'pay_rate',
    pay_period: 'pay_period',
    overtime_status: 'compensation_overtime_status',
    overtime_rate: 'compensation_overtime_rate',
    reason: 'compensation_change_reason',
    comment: 'compensation_comment',
  },
  status_history: {},
  job_history: {},
  bonus: { amount: 'bonus_amount', reason: 'bonus_reason', comment: 'bonus_comment' },
  commission: { amount: 'commission_amount', comment: 'commission_comment' },
  equity: {
    grant_type: 'equity_grant_type',
    custom_name: 'equity_custom_grant_type_name',
    grant_date: 'equity_grant_date',
    vesting_start: 'equity_vesting_start_date',
    granted: 'equity_of_equity_granted',
    strike_price: 'equity_strike_price',
    schedule: 'equity_vesting_schedule',
    vesting_months: 'equity_vesting_months',
    cliff_months: 'equity_cliff_months',
  },
  shift: {
    allowance: 'uk_shift_differential_allowance_shift_differential_allowance',
    start_date: 'uk_shift_differential_allowance_differential_allowance_start',
    end_date: 'uk_shift_differential_allowance_differential_allowance_end_d',
  },
};
export const OLD_KEYS = RECORD_KEYS.flatMap((k) => Object.values(OLD_FIELDS[k]));

/**
 * Reads the lists from parsed details, or from form values where each list is a JSON string.
 * Without a list, values saved in the old plain fields are read as one entry.
 */
export function readRecords(source: Record<string, any>): Records {
  const list = (key: RecordKey): Entry[] => {
    const value = source[key];
    if (value === undefined) {
      const old = Object.entries(OLD_FIELDS[key]).filter(([, field]) => source[field]);
      return old.length ? [Object.fromEntries(old.map(([entry, field]) => [entry, String(source[field])]))] : [];
    }
    try {
      const rows = typeof value === 'string' ? JSON.parse(value) : value;
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  };
  return Object.fromEntries(RECORD_KEYS.map((key) => [key, list(key)])) as Records;
}

const todayIso = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** The pay in force today: the latest entry that has started, or else one saved without a date. */
export function currentIndex(rows: Entry[]): number {
  let best = -1;
  rows.forEach((row, i) => {
    const date = row.effective_date || '';
    if (date <= todayIso() && (best < 0 || date > (rows[best].effective_date || ''))) best = i;
  });
  return best;
}

/** The current pay under the old field names, which the quick form and new-hire records still read. */
export function currentPayFields(rows: Entry[]): Record<string, string> {
  const row = rows[currentIndex(rows)];
  if (!row) return {};
  return Object.fromEntries(Object.entries(OLD_FIELDS.compensation).flatMap(([entry, field]) => (row[entry] ? [[field, row[entry]]] : [])));
}

export interface Choice {
  value: string;
  label: string;
}

interface Column {
  key: string;
  label: string;
  type?: 'date' | 'select' | 'area';
  options?: string[];
  required?: boolean;
  /** Not typed in: the list works it out from this date field. */
  expiryOf?: string;
  /** What the list shows, when it is more than the value itself. */
  show?: (row: Entry) => string;
  /** Asked in the pop-up, but shown in the list as part of another column. */
  popupOnly?: boolean;
  /** Heading in the pop-up, when it differs from the list's. */
  popupLabel?: string;
  /** A box of several lines. */
  multiline?: boolean;
  /** In the pop-up, only shown for an entry that already has a value. */
  onlyIfSet?: boolean;
  /** Picked from records that exist (value is an id), so nothing new can be added. */
  choices?: Choice[];
  /** Several can be ticked. */
  multiple?: boolean;
  /** Filled in for a new entry. */
  initial?: string;
}

const VISAS = ['Work Visa', 'Business Visa', 'Student Visa', 'Tourist Visa', 'Dependent Visa', 'Residence Permit', 'Other'];
export const COUNTRIES = [
  'Nepal', 'India', 'Bangladesh', 'Bhutan', 'Sri Lanka', 'Pakistan', 'China', 'Japan', 'South Korea', 'Malaysia', 'Singapore', 'Thailand',
  'United Arab Emirates', 'Qatar', 'Saudi Arabia', 'Kuwait', 'United Kingdom', 'USA', 'Canada', 'Australia', 'New Zealand', 'Germany', 'France', 'Other',
];
const payRate = (row: Entry) => {
  if (!row.pay_rate) return '';
  const amount = Number(row.pay_rate);
  const money = Number.isFinite(amount) ? amount.toLocaleString('en-US', { minimumFractionDigits: 2 }) : row.pay_rate;
  return `NPR ${money}${row.pay_period ? ` / ${row.pay_period}` : ''}`;
};
const overtime = (row: Entry) => [row.overtime_status, row.overtime_rate && `@ ${row.overtime_rate}`].filter(Boolean).join(' ');
const money = (key: string) => (row: Entry) => {
  const amount = Number(row[key]);
  if (!row[key]) return '';
  return `NPR ${Number.isFinite(amount) ? amount.toLocaleString('en-US', { minimumFractionDigits: 2 }) : row[key]}`;
};
const DEGREES = ['High School', 'Diploma', "Bachelor's", "Master's", 'Doctorate', 'Other'];

const TABLES: { key: RecordKey; title: string; empty: string; columns: Column[] }[] = [
  {
    key: 'status_history',
    title: 'Employment Status',
    empty: 'No employment status entries have been added.',
    columns: [
      { key: 'effective_date', label: 'Effective Date', type: 'date', required: true, initial: 'today' },
      { key: 'status', label: 'Employment Status', type: 'select', options: ['Contractor', 'Full-Time', 'Furloughed', 'Part-Time', 'Terminated'], required: true },
      { key: 'comment', label: 'Comment', multiline: true },
    ],
  },
  {
    key: 'job_history',
    title: 'Job Information',
    empty: 'No job information entries have been added.',
    columns: [
      { key: 'effective_date', label: 'Effective Date', type: 'date', required: true, initial: 'today' },
      { key: 'location', label: 'Location', type: 'select' },
      { key: 'division_id', label: 'Division', type: 'select' },
      { key: 'department_id', label: 'Department', type: 'select' },
      { key: 'teams', label: 'Teams', type: 'select', options: [], multiple: true },
      { key: 'job_title', label: 'Job Title', required: true },
      { key: 'manager_id', label: 'Reports To', type: 'select' },
    ],
  },
  {
    key: 'bonus',
    title: 'Bonus',
    empty: 'No bonus entries have been added.',
    columns: [
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'amount', label: 'Amount', required: true, show: money('amount') },
      { key: 'reason', label: 'Reason', type: 'select', options: ['Performance', 'Annual', 'Referral', 'Signing', 'Festival', 'Other'] },
      { key: 'comment', label: 'Comment', multiline: true },
    ],
  },
  {
    key: 'commission',
    title: 'Commission',
    empty: 'No commission entries have been added.',
    columns: [
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'amount', label: 'Amount', required: true, show: money('amount') },
      { key: 'comment', label: 'Comment', multiline: true },
    ],
  },
  {
    key: 'equity',
    title: 'Equity',
    empty: 'No equity entries have been added.',
    columns: [
      { key: 'grant_type', label: 'Grant Type', type: 'select', options: ['ISO', 'NSO', 'RSU', 'ESPP', 'Other'] },
      { key: 'custom_name', label: 'Custom Grant Type Name' },
      { key: 'grant_date', label: 'Grant Date', type: 'date' },
      { key: 'vesting_start', label: 'Vesting Start Date', type: 'date' },
      { key: 'granted', label: '# of Equity Granted' },
      { key: 'strike_price', label: 'Strike Price', show: money('strike_price') },
      { key: 'schedule', label: 'Vesting Schedule', type: 'select', options: ['Monthly', 'Quarterly', 'Annually'] },
      { key: 'vesting_months', label: 'Vesting Months' },
      { key: 'cliff_months', label: 'Cliff Months' },
    ],
  },
  {
    key: 'shift',
    title: 'UK: Shift Differential Allowance',
    empty: 'No shift differential allowance entries have been added.',
    columns: [
      { key: 'allowance', label: 'Shift Differential Allowance', required: true },
      { key: 'start_date', label: 'Differential Allowance Start Date', type: 'date' },
      { key: 'end_date', label: 'Differential Allowance End Date', type: 'date' },
    ],
  },
  {
    key: 'compensation',
    title: 'Compensation',
    empty: 'No compensation entries have been added.',
    columns: [
      { key: 'effective_date', label: 'Effective Date', type: 'date', required: true, initial: 'today' },
      { key: 'pay_schedule', label: 'Pay Schedule', type: 'select', options: ['Monthly', 'Twice a month', 'Bi-weekly', 'Weekly'] },
      { key: 'pay_type', label: 'Pay Type', type: 'select', options: ['Salary', 'Hourly'] },
      { key: 'pay_rate', label: 'Pay Rate', required: true, show: payRate },
      { key: 'pay_period', label: 'Per', type: 'select', options: ['Year', 'Month', 'Day', 'Hour'], popupOnly: true, initial: 'Year' },
      { key: 'overtime_status', label: 'Overtime', type: 'select', options: ['Exempt', 'Non-exempt'], show: overtime, popupLabel: 'Overtime Status' },
      { key: 'overtime_rate', label: 'Overtime Rate', popupOnly: true, onlyIfSet: true },
      { key: 'reason', label: 'Change Reason', type: 'select', options: ['New hire', 'Promotion', 'Annual review', 'Market adjustment', 'Other'] },
      { key: 'comment', label: 'Comment', multiline: true },
    ],
  },
  {
    key: 'visas',
    title: 'Visa Information',
    empty: 'No visa information entries have been added.',
    columns: [
      { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'visa', label: 'Visa', type: 'select', options: VISAS, required: true },
      { key: 'country', label: 'Issuing Country', type: 'select', options: COUNTRIES, required: true, initial: 'Nepal' },
      { key: 'issued', label: 'Issued', type: 'date' },
      { key: 'expiration', label: 'Expiration', type: 'date', required: true },
      { key: 'status', label: 'Status', expiryOf: 'expiration' },
      { key: 'note', label: 'Note' },
    ],
  },
  {
    key: 'licenses',
    title: 'Drivers License Details',
    empty: 'No drivers license details entries have been added.',
    columns: [
      { key: 'number', label: 'License No' },
      { key: 'issue_date', label: 'Issue Date', type: 'date' },
      { key: 'expiry_date', label: 'Expiry Date', type: 'date' },
      { key: 'code', label: 'Code' },
      { key: 'vehicle_registration', label: 'Vehicle Registration' },
    ],
  },
  {
    key: 'experience',
    title: 'Previous Work Experience',
    empty: 'No previous work experience entries have been added.',
    columns: [
      { key: 'start_date', label: 'Start Date', type: 'date' },
      { key: 'end_date', label: 'End Date', type: 'date' },
      { key: 'company', label: 'Company' },
      { key: 'responsibilities', label: 'Major Responsibilities', type: 'area' },
    ],
  },
];

const input = 'w-full min-h-[46px] px-4 py-2 border border-gray-400 rounded-xl shadow-sm text-sm text-gray-800 bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:shadow-none disabled:border-gray-300';
const filled = (row: Entry) => Object.values(row).some((v) => v.trim());
const pill = 'px-4 py-2 rounded-full border border-indigo-600 text-indigo-700 text-sm font-semibold hover:bg-indigo-50';
const primary = 'px-5 py-2 rounded-full bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50';

/** A visa counts as near to expiry this many days ahead. */
const EXPIRY_WARNING_DAYS = 90;

/** Red once the date has passed, orange when it is close, otherwise nothing. */
function ExpiryBadge({ date }: { date?: string }) {
  if (!date) return null;
  const [y, m, d] = date.split('-').map(Number);
  const now = new Date();
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  if (!(days <= EXPIRY_WARNING_DAYS)) return null;
  const expired = days < 0;
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${expired ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
      {expired ? 'Expired' : days === 0 ? 'Expires today' : `Expires in ${days} day${days === 1 ? '' : 's'}`}
    </span>
  );
}

function Control({ column, value, onChange, disabled }: { column: Column; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  if (column.type === 'date') {
    return disabled ? <input disabled value={value} className={input} /> : <DatePicker value={value} onChange={onChange} className={input} />;
  }
  if (column.choices) {
    return (
      <Clearable value={disabled ? '' : value} onClear={() => onChange('')} label={column.label}>
        <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={input} aria-label={column.label}>
          <option value="">–Select–</option>
          {column.choices.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Clearable>
    );
  }
  if (column.type === 'select') {
    // "Add..." takes a choice that is not listed; it is remembered for next time.
    return disabled ? (
      <input disabled value={value} className={input} aria-label={column.label} />
    ) : (
      <SelectWithAdd
        multiple={column.multiple}
        storageKey={`employee-record-${column.key}-options`}
        defaults={column.options!}
        value={value}
        onChange={onChange}
        placeholder="–Select–"
        noun={column.label.toLowerCase()}
        inputClass={`${input} min-w-0`}
      />
    );
  }
  return <input value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={input} aria-label={column.label} />;
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  const iconFor = useStepIcons();
  return (
    <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="flex items-center gap-3 text-lg font-bold text-indigo-800">
          <span aria-hidden className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-xl shrink-0 empty:hidden">{iconFor(title)}</span>
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Whose record the entry is for; shown at the top of the entry window. */
export interface Person {
  name: string;
  title?: string;
  photo?: string | null;
}

interface Props {
  person: Person;
  /** Choices taken from existing records, by column key. */
  choices?: Record<string, Choice[]>;
  /** Makes a column's value a link. */
  links?: Record<string, (value: string) => string>;
  records: Records;
  /** Saves one list. */
  onSave: (key: RecordKey, rows: Entry[]) => void | Promise<void>;
  canEdit: boolean;
  /** Inside the employee form changes go straight into the form; elsewhere they need their own Save button. */
  inForm?: boolean;
  /** Other fields of the subsection, shown at the foot of its card. */
  extra?: React.ReactNode;
}

function Education({ records, onSave, canEdit, inForm, extra }: Props) {
  const [draft, setDraft] = useState<Entry[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const saved = records.education;
  const shown = draft ?? saved;
  // Someone who can edit always has a blank entry to type into.
  const rows: Entry[] = shown.length || !canEdit ? shown : [{}];

  const change = (next: Entry[]) => (inForm ? onSave('education', next) : setDraft(next));
  const set = (i: number, key: string, value: string) => change(rows.map((r, x) => (x === i ? { ...r, [key]: value } : r)));

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave('education', rows.filter(filled));
      setDraft(null);
    } catch {
      setError('Could not save the education details');
    } finally {
      setSaving(false);
    }
  };

  const field = (row: Entry, i: number, column: Column, width: string) => (
    <div className={`w-full ${width}`}>
      <span className="block text-sm text-gray-900 mb-1">{column.label}</span>
      <Control column={column} value={row[column.key] || ''} onChange={(v) => set(i, column.key, v)} disabled={!canEdit} />
    </div>
  );

  return (
    <Section title="Education">
      {!rows.length && <p className="text-sm text-gray-500">No education entries have been added.</p>}
      {rows.map((row, i) => (
        <div key={i} className="flex items-start gap-3 pb-4 mb-4 border-b border-gray-100">
          <div className="flex-1 min-w-0 space-y-4">
            {field(row, i, { key: 'institution', label: 'College/Institution' }, 'sm:w-96')}
            <div className="flex flex-wrap gap-4">
              {field(row, i, { key: 'degree', label: 'Degree', type: 'select', options: DEGREES }, 'sm:w-60')}
              {field(row, i, { key: 'major', label: 'Major/Specialization' }, 'sm:w-80')}
              {field(row, i, { key: 'gpa', label: 'GPA' }, 'sm:w-24')}
            </div>
            <div className="flex flex-wrap gap-4">
              {field(row, i, { key: 'start_date', label: 'Start Date', type: 'date' }, 'sm:w-56')}
              {field(row, i, { key: 'end_date', label: 'End Date', type: 'date' }, 'sm:w-56')}
            </div>
          </div>
          {canEdit && (
            <button type="button" onClick={() => change(rows.filter((_, x) => x !== i))} aria-label="Remove education" title="Remove" className="p-2 text-gray-500 hover:text-red-600">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
              </svg>
            </button>
          )}
        </div>
      ))}
      {error && <p className="text-sm text-red-700 mb-2">{error}</p>}
      {canEdit && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => change([...rows, {}])} className="text-sm font-semibold text-indigo-700 hover:underline">
            ⊕ Add Education
          </button>
          {draft && (
            <span className="flex gap-3">
              <button type="button" onClick={() => setDraft(null)} className="text-sm font-semibold text-gray-600 hover:underline">
                Cancel
              </button>
              <button type="button" disabled={saving} onClick={save} className={primary}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </span>
          )}
        </div>
      )}
      {extra && <div className="mt-4">{extra}</div>}
    </Section>
  );
}

function EntryTable({ table: base, records, onSave, canEdit, extra, person, choices, links }: Props & { table: (typeof TABLES)[number] }) {
  const table = { ...base, columns: base.columns.map((c) => (choices?.[c.key] ? { ...c, choices: choices[c.key] } : c)) };
  const rows = records[table.key];
  const listed = table.columns.filter((c) => !c.popupOnly);
  // Histories with an effective date mark the entry in force; other dated lists are only sorted.
  const dated = table.columns.some((c) => c.key === 'effective_date');
  const dateKey = table.columns.find((c) => c.type === 'date' && ['effective_date', 'date', 'grant_date'].includes(c.key))?.key;
  const current = dated ? currentIndex(rows) : -1;
  // Each row keeps its own position, which editing and deleting use.
  const ordered = rows.map((row, i) => ({ row, i }));
  if (dateKey) ordered.sort((a, b) => (b.row[dateKey] || '').localeCompare(a.row[dateKey] || ''));
  const shown = (row: Entry, c: Column) => {
    if (c.show) return c.show(row);
    const text = c.choices ? c.choices.find((o) => o.value === row[c.key])?.label || '' : row[c.key];
    const link = links?.[c.key];
    return link && row[c.key] ? (
      <a href={link(row[c.key])} className="text-indigo-700 hover:underline">
        {text}
      </a>
    ) : (
      text
    );
  };
  // The entry being typed; index is rows.length for a new one.
  const [editing, setEditing] = useState<{ index: number; row: Entry } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { toasts, addToast, removeToast } = useToast();
  // Row waiting for the user to confirm its deletion.
  const [deleting, setDeleting] = useState<number | null>(null);

  const save = async (next: Entry[], done: string, failed = 'Could not save the entry') => {
    setSaving(true);
    setError('');
    try {
      await onSave(table.key, next);
      setEditing(null);
      addToast(done, 'success');
    } catch {
      setError(failed);
      addToast(failed, 'error');
    } finally {
      setSaving(false);
    }
  };
  const remove = () => {
    const index = deleting;
    setDeleting(null);
    if (index !== null) save(rows.filter((_, x) => x !== index), `${table.title} entry deleted`, 'Could not delete the entry');
  };
  const open = (index: number, row: Entry) => {
    setError('');
    setEditing({ index, row });
  };
  const close = () => {
    setError('');
    setEditing(null);
  };
  const isOpen = !!editing;
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // While a pop-up is open the page behind it stays still.
  const locked = isOpen || deleting !== null;
  useEffect(() => {
    if (!locked) return;
    const { style } = document.documentElement;
    const before = { overflow: style.overflow, paddingRight: style.paddingRight };
    // Keeps the page from shifting sideways when its scrollbar goes.
    style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
    style.overflow = 'hidden';
    return () => {
      Object.assign(style, before);
    };
  }, [locked]);

  const commit = () => {
    if (!editing) return;
    const missing = table.columns.find((c) => c.required && !(editing.row[c.key] || '').trim());
    if (missing) return setError(`${missing.label} is required`);
    if (!filled(editing.row)) return setError('Fill in at least one field');
    const next = [...rows];
    next[editing.index] = editing.row;
    save(next, `${table.title} entry ${editing.index < rows.length ? 'updated' : 'added'} successfully`);
  };

  return (
    <Section
      title={table.title}
      action={
        canEdit && (
          <button
            type="button"
            onClick={() => {
              // A job change usually alters one or two things, so a new job entry starts from the job held now.
              const held = table.key === 'job_history' ? rows[currentIndex(rows)] : undefined;
              const initial = Object.fromEntries(table.columns.filter((c) => c.initial).map((c) => [c.key, c.initial === 'today' ? todayIso() : c.initial!]));
              open(rows.length, { ...held, ...initial });
            }}
            className={pill}
          >
            Add Entry
          </button>
        )
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-gray-100 text-gray-800">
              {listed.map((c) => (
                <th key={c.key} className="px-4 py-3 font-semibold whitespace-nowrap">
                  {c.label}
                </th>
              ))}
              {canEdit && <th className="px-4 py-3" />}
            </tr>
          </thead>
          <tbody>
            {ordered.map(({ row, i }) => (
              <tr key={i} className={`border-b border-gray-100 ${!dated || i === current ? 'text-gray-900' : 'text-gray-500'}`}>
                {listed.map((c, column) => (
                  <td key={c.key} className="px-4 py-3 whitespace-pre-line">
                    {column === 0 && i === current && <span title="Current" className="inline-block w-2 h-2 rounded-full bg-green-600 mr-2" />}
                    {c.expiryOf ? <ExpiryBadge date={row[c.expiryOf]} /> : shown(row, c)}
                  </td>
                ))}
                {canEdit && (
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <ActionButtons onEdit={() => open(i, row)} onDelete={() => setDeleting(i)} />
                  </td>
                )}
              </tr>
            ))}
            {!rows.length && (
              <tr className="border-b border-gray-100">
                <td colSpan={listed.length + 1} className="px-4 py-4 text-gray-500">
                  {table.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!editing && error && <p className="text-sm text-red-700 mt-2">{error}</p>}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div role="dialog" aria-modal="true" aria-label={`${table.title} item`} className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden text-left">
            <div className="flex items-center justify-between gap-3 px-6 py-4 bg-gray-100">
              <h4 className="text-xl font-bold text-indigo-800">
                {editing.index < rows.length ? 'Edit' : 'Add'} {table.title} Item
              </h4>
              <button type="button" onClick={close} aria-label="Close" className="w-10 h-10 shrink-0 rounded-full border border-gray-300 bg-white text-gray-700 hover:bg-gray-50">
                ✕
              </button>
            </div>

            <div className="flex items-center gap-4 mx-6 py-4 border-b border-gray-200">
              {person.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img data-photo src={person.photo} alt="" className="w-14 h-14 rounded-xl object-cover" />
              ) : (
                <DefaultAvatar className="w-14 h-14 rounded-xl">
                  <span data-photo className="w-14 h-14 rounded-xl bg-indigo-100 text-indigo-700 text-xl font-bold flex items-center justify-center">
                    {person.name.charAt(0).toUpperCase() || '👤'}
                  </span>
                </DefaultAvatar>
              )}
              <div className="min-w-0">
                <p className="text-lg font-bold text-gray-900">{person.name || 'New employee'}</p>
                <p className="text-sm text-gray-500">{person.title}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-4 space-y-4 min-h-[18rem]">
              {table.columns
                // "Per" sits beside Pay Rate, below.
                .filter((c) => !c.expiryOf && c.key !== 'pay_period' && (!c.onlyIfSet || rows[editing.index]?.[c.key]))
                .map((c) => {
                  const control = (column: Column) => (
                    <Control column={column} value={editing.row[column.key] || ''} onChange={(v) => setEditing((old) => old && { ...old, row: { ...old.row, [column.key]: v } })} />
                  );
                  const per = c.key === 'pay_rate' && table.columns.find((x) => x.key === 'pay_period');
                  return (
                    <div key={c.key} className={per ? '' : c.multiline ? 'w-full sm:w-[26rem]' : c.type === 'date' ? 'w-full sm:w-56' : 'w-full sm:w-72'}>
                      <span className="block text-sm text-gray-900 mb-1">
                        {c.popupLabel || c.label}
                        {c.required && '*'}
                      </span>
                      {per ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="relative w-full sm:w-52">
                            <input
                              inputMode="decimal"
                              aria-label={c.label}
                              value={editing.row[c.key] || ''}
                              onChange={(e) => {
                                const amount = e.target.value.replace(/[^\d.]/g, '');
                                setEditing((old) => old && { ...old, row: { ...old.row, [c.key]: amount } });
                              }}
                              className={`${input} pr-16`}
                            />
                            <span className="absolute right-0 top-2 bottom-2 w-14 border-l border-gray-300 flex items-center justify-center text-xs font-semibold text-gray-600">NPR</span>
                          </div>
                          <span className="text-sm text-gray-700">per</span>
                          <div className="w-full sm:w-52">{control(per)}</div>
                        </div>
                      ) : c.multiline ? (
                        <textarea
                          rows={3}
                          aria-label={c.label}
                          value={editing.row[c.key] || ''}
                          onChange={(e) => {
                            const text = e.target.value;
                            setEditing((old) => old && { ...old, row: { ...old.row, [c.key]: text } });
                          }}
                          className={input}
                        />
                      ) : (
                        control(c)
                      )}
                    </div>
                  );
                })}
            </div>

            <div className="flex items-center justify-end gap-5 px-6 py-4 bg-gray-100">
              {error && <p className="mr-auto text-sm text-red-700">{error}</p>}
              <button type="button" onClick={close} className="text-sm font-semibold text-indigo-700 hover:underline">
                Cancel
              </button>
              <button type="button" disabled={saving} onClick={commit} className={primary}>
                {saving ? 'Saving...' : table.key === 'compensation' ? 'OK' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {extra && <div className="mt-4">{extra}</div>}
      <ConfirmDialog
        isOpen={deleting !== null}
        options={{
          title: `Delete ${table.title} entry?`,
          message: 'This entry will be removed. This cannot be undone.',
          confirmText: 'Delete',
          isDangerous: true,
        }}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </Section>
  );
}

/** One of the entry cards. */
export default function RecordSection({ only, ...props }: Props & { only: RecordKey }) {
  const table = TABLES.find((t) => t.key === only);
  return table ? <EntryTable table={table} {...props} /> : <Education {...props} />;
}
