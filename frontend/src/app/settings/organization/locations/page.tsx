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

interface Location {
  id: string;
  code: string;
  name: string;
  description: string | null;
  company_id: string;
  location_type: string;
  location_group: string | null;
  geo_zone: string | null;
  location_manager_id: string | null;
  time_zone: string;
  weekly_hours: number | null;
  working_days: string[];
  country: string;
  street_address: string | null;
  address_line2: string | null;
  state: string | null;
  district: string | null;
  city: string | null;
  ward_number: string | null;
  postal_code: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  effective_start: string;
  effective_end: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  company: { id: string; name: string };
  manager: { id: string; first_name: string; last_name: string } | null;
}

interface FormState {
  code: string;
  name: string;
  description: string;
  company_id: string;
  location_group: string;
  geo_zone: string;
  location_type: string;
  location_manager_id: string;
  time_zone: string;
  weekly_hours: string;
  working_days: string[];
  country: string;
  street_address: string;
  address_line2: string;
  state: string;
  district: string;
  city: string;
  ward_number: string;
  postal_code: string;
  email: string;
  phone: string;
  effective_start: string;
  effective_end: string;
  status: 'ACTIVE' | 'INACTIVE';
  notes: string;
}

const LOCATION_TYPES: { value: string; label: string }[] = [
  { value: 'HEAD_OFFICE', label: 'Head Office' },
  { value: 'BRANCH', label: 'Branch' },
  { value: 'FACTORY', label: 'Factory' },
  { value: 'PROJECT_OFFICE', label: 'Project Office' },
  { value: 'WAREHOUSE', label: 'Warehouse' },
  { value: 'REMOTE', label: 'Remote' },
  { value: 'CLIENT_SITE', label: 'Client Site' },
];
const typeLabel = (v: string) => LOCATION_TYPES.find((t) => t.value === v)?.label || v;

const WEEK_DAYS = [
  { value: 'SUN', label: 'Sun' },
  { value: 'MON', label: 'Mon' },
  { value: 'TUE', label: 'Tue' },
  { value: 'WED', label: 'Wed' },
  { value: 'THU', label: 'Thu' },
  { value: 'FRI', label: 'Fri' },
  { value: 'SAT', label: 'Sat' },
];

const NEPAL = 'Nepal';
const NEPAL_PROVINCES = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'];
const COUNTRIES = [
  'Nepal', 'India', 'Bangladesh', 'Bhutan', 'Sri Lanka', 'Pakistan', 'China', 'Japan', 'Singapore',
  'United Arab Emirates', 'Qatar', 'Saudi Arabia', 'United Kingdom', 'USA', 'Canada', 'Australia', 'Germany',
];
const FALLBACK_ZONES = [
  'Asia/Kathmandu', 'Asia/Kolkata', 'Asia/Dhaka', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo',
  'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney', 'UTC',
];

const today = () => new Date().toISOString().slice(0, 10);
const day = (iso: string) => iso.slice(0, 10);

const blankForm = (company_id: string): FormState => ({
  code: '',
  name: '',
  description: '',
  company_id,
  location_group: '',
  geo_zone: '',
  location_type: '',
  location_manager_id: '',
  time_zone: 'Asia/Kathmandu',
  weekly_hours: '',
  working_days: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'],
  country: NEPAL,
  street_address: '',
  address_line2: '',
  state: '',
  district: '',
  city: '',
  ward_number: '',
  postal_code: '',
  email: '',
  phone: '',
  effective_start: today(),
  effective_end: '',
  status: 'ACTIVE',
  notes: '',
});

const toForm = (l: Location): FormState => ({
  code: l.code,
  name: l.name,
  description: l.description || '',
  company_id: l.company_id,
  location_group: l.location_group || '',
  geo_zone: l.geo_zone || '',
  location_type: l.location_type,
  location_manager_id: l.location_manager_id || '',
  time_zone: l.time_zone,
  weekly_hours: l.weekly_hours === null ? '' : String(l.weekly_hours),
  working_days: l.working_days,
  country: l.country,
  street_address: l.street_address || '',
  address_line2: l.address_line2 || '',
  state: l.state || '',
  district: l.district || '',
  city: l.city || '',
  ward_number: l.ward_number || '',
  postal_code: l.postal_code || '',
  email: l.email || '',
  phone: l.phone || '',
  effective_start: day(l.effective_start),
  effective_end: l.effective_end ? day(l.effective_end) : '',
  status: l.status,
  notes: l.notes || '',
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

function useTimeZones(): string[] {
  return useMemo(() => {
    try {
      const list = (Intl as any).supportedValuesOf?.('timeZone') as string[] | undefined;
      if (list?.length) return list.includes('UTC') ? list : [...list, 'UTC'];
    } catch {
      /* fall through */
    }
    return FALLBACK_ZONES;
  }, []);
}

export default function LocationsSettingsPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();
  const timeZones = useTimeZones();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState<{ editing?: Location } | null>(null);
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
      const res = await apiClient.getLocations(orgId, companyId || undefined);
      setLocations(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load locations'));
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

  const peopleOptions = useMemo(
    () => employees.filter((e) => e.company_id === form.company_id),
    [employees, form.company_id]
  );

  // Existing groups / zones are offered as suggestions so spelling stays consistent.
  const groupSuggestions = useMemo(
    () => Array.from(new Set(locations.map((l) => l.location_group).filter(Boolean) as string[])),
    [locations]
  );
  const zoneSuggestions = useMemo(
    () => Array.from(new Set(locations.map((l) => l.geo_zone).filter(Boolean) as string[])),
    [locations]
  );

  const countryOptions = useMemo(
    () => (form.country && !COUNTRIES.includes(form.country) ? [form.country, ...COUNTRIES] : COUNTRIES),
    [form.country]
  );
  const zoneOptions = useMemo(
    () => (form.time_zone && !timeZones.includes(form.time_zone) ? [form.time_zone, ...timeZones] : timeZones),
    [form.time_zone, timeZones]
  );
  const isNepal = form.country === NEPAL;

  const openCreate = () => {
    setForm(blankForm(filterCompanyId && companyById.has(filterCompanyId) ? filterCompanyId : ''));
    setFormError('');
    setView({});
  };

  const openEdit = (l: Location) => {
    setForm(toForm(l));
    setFormError('');
    setView({ editing: l });
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const toggleDay = (d: string) =>
    setForm((f) => ({
      ...f,
      working_days: f.working_days.includes(d) ? f.working_days.filter((x) => x !== d) : [...f.working_days, d],
    }));

  const handleSave = async () => {
    if (!org) return;
    if (!form.code.trim()) return setFormError('Location Code is required');
    if (!form.name.trim()) return setFormError('Location Name is required');
    if (!form.company_id) return setFormError('Legal Entity is required');
    if (!form.location_type) return setFormError('Location Type is required');
    if (!form.time_zone) return setFormError('Timezone is required');
    if (!form.country) return setFormError('Country / Region is required');
    if (!form.street_address.trim()) return setFormError('Address Line 1 is required');
    if (!form.effective_start) return setFormError('Effective Start Date is required');
    if (form.effective_end && form.effective_end < form.effective_start) {
      return setFormError('Effective End Date must not be before the Effective Start Date');
    }
    if (form.weekly_hours !== '' && (isNaN(Number(form.weekly_hours)) || Number(form.weekly_hours) < 0 || Number(form.weekly_hours) > 168)) {
      return setFormError('Standard Weekly Hours must be a number between 0 and 168');
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return setFormError('Official Email is not a valid email address');
    }

    const t = (v: string) => v.trim() || null;
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: t(form.description),
      company_id: form.company_id,
      location_group: t(form.location_group),
      geo_zone: t(form.geo_zone),
      location_type: form.location_type,
      location_manager_id: form.location_manager_id || null,
      time_zone: form.time_zone,
      weekly_hours: form.weekly_hours === '' ? null : Number(form.weekly_hours),
      working_days: form.working_days,
      country: form.country,
      street_address: form.street_address.trim(),
      address_line2: t(form.address_line2),
      state: t(form.state),
      district: t(form.district),
      city: t(form.city),
      ward_number: t(form.ward_number),
      postal_code: t(form.postal_code),
      email: t(form.email),
      phone: t(form.phone),
      effective_start: form.effective_start,
      effective_end: form.effective_end || null,
      status: form.status,
      notes: t(form.notes),
    };

    try {
      setSaving(true);
      if (view?.editing) {
        await apiClient.updateLocation(org.id, view.editing.id, payload);
        addToast(`Location "${payload.name}" updated successfully!`, 'success');
      } else {
        await apiClient.createLocation(org.id, payload);
        addToast(`Location "${payload.name}" created successfully!`, 'success');
      }
      setView(null);
      await load(org.id, filterCompanyId);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to save location');
      setFormError(message);
      addToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (l: Location) => {
    confirm(
      {
        title: 'Delete Location',
        message: `Are you sure you want to delete "${l.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteLocation(org!.id, l.id);
          addToast('Location deleted successfully!', 'success');
          await load(org!.id, filterCompanyId);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete location'), 'error');
        }
      }
    );
  };

  // ---------- Form view ----------
  if (view) {
    const company = companyById.get(form.company_id);
    return (
      <div className="p-6">
        <div className="w-full bg-white border border-gray-200 rounded-3xl shadow-sm p-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{view.editing ? 'Edit Location' : 'Create Location'}</h2>
              <p className="text-xs text-gray-500 mt-1">
                Organization Setup / Locations / {view.editing ? 'Edit' : 'Create'}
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
              <label className={labelClass}>Location Code <Req /></label>
              <input
                type="text"
                autoComplete="off"
                value={form.code}
                onChange={(e) => set('code', e.target.value.toUpperCase())}
                placeholder="LOC-001"
                className={inputClass}
              />
              <p className={hintClass}>Unique within the legal entity.</p>
            </div>
            <div>
              <label className={labelClass}>Location Name <Req /></label>
              <input
                type="text"
                autoComplete="off"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Kathmandu Head Office"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Describe this location"
                className={areaClass}
              />
            </div>
          </Section>

          <Section title="B. Organization Assignment">
            <div>
              <label className={labelClass}>Legal Entity <Req /></label>
              <select
                value={form.company_id}
                onChange={(e) => setForm((f) => ({ ...f, company_id: e.target.value, location_manager_id: '' }))}
                className={inputClass}
              >
                <option value="">Select legal entity</option>
                {companyOptions.map(({ company: c, depth }) => (
                  <option key={c.id} value={c.id}>
                    {'\u00A0\u00A0\u00A0'.repeat(depth)}
                    {depth > 0 ? '└ ' : ''}
                    {c.name}
                  </option>
                ))}
              </select>
              <p className={hintClass}>The registered company this location belongs to.</p>
            </div>
            <div>
              <label className={labelClass}>Location Group</label>
              <input
                type="text"
                list="location-groups"
                autoComplete="off"
                value={form.location_group}
                onChange={(e) => set('location_group', e.target.value)}
                placeholder="e.g. Corporate Offices"
                className={inputClass}
              />
              <datalist id="location-groups">
                {groupSuggestions.map((g) => <option key={g} value={g} />)}
              </datalist>
              <p className={hintClass}>Optional. Pick an existing group or type a new one.</p>
            </div>
            <div>
              <label className={labelClass}>Geo Zone</label>
              <input
                type="text"
                list="geo-zones"
                autoComplete="off"
                value={form.geo_zone}
                onChange={(e) => set('geo_zone', e.target.value)}
                placeholder="e.g. Kathmandu Valley"
                className={inputClass}
              />
              <datalist id="geo-zones">
                {zoneSuggestions.map((g) => <option key={g} value={g} />)}
              </datalist>
              <p className={hintClass}>Optional. Pick an existing zone or type a new one.</p>
            </div>
          </Section>

          <Section title="C. Location Details">
            <div>
              <label className={labelClass}>Location Type <Req /></label>
              <select value={form.location_type} onChange={(e) => set('location_type', e.target.value)} className={inputClass}>
                <option value="">Select type</option>
                {LOCATION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Location Manager</label>
              <select
                value={form.location_manager_id}
                onChange={(e) => set('location_manager_id', e.target.value)}
                disabled={!form.company_id}
                className={inputClass}
              >
                <option value="">Not assigned</option>
                {peopleOptions.map((e) => (
                  <option key={e.id} value={e.id}>{personName(e)}</option>
                ))}
              </select>
              <p className={hintClass}>
                {form.company_id && peopleOptions.length === 0
                  ? `No employees found in ${company?.name}.`
                  : 'Employees of the selected legal entity.'}
              </p>
            </div>
            <div>
              <label className={labelClass}>Timezone <Req /></label>
              <select value={form.time_zone} onChange={(e) => set('time_zone', e.target.value)} className={inputClass}>
                {zoneOptions.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Standard Weekly Hours</label>
              <input
                type="number"
                min={0}
                max={168}
                step="0.5"
                value={form.weekly_hours}
                onChange={(e) => set('weekly_hours', e.target.value)}
                placeholder="48"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <span className={labelClass}>Weekly Working Days</span>
              <div className="flex flex-wrap gap-2">
                {WEEK_DAYS.map((d) => {
                  const on = form.working_days.includes(d.value);
                  return (
                    <button
                      type="button"
                      key={d.value}
                      onClick={() => toggleDay(d.value)}
                      aria-pressed={on}
                      className={`px-4 py-1.5 rounded-full text-sm border transition ${
                        on ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Section>

          <Section title="D. Business Address">
            <div>
              <label className={labelClass}>Country / Region <Req /></label>
              <select
                value={form.country}
                onChange={(e) => setForm((f) => ({ ...f, country: e.target.value, state: '' }))}
                className={inputClass}
              >
                {countryOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Address Line 1 <Req /></label>
              <input
                type="text"
                autoComplete="off"
                value={form.street_address}
                onChange={(e) => set('street_address', e.target.value)}
                placeholder="Street / tole / building"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Address Line 2</label>
              <input
                type="text"
                autoComplete="off"
                value={form.address_line2}
                onChange={(e) => set('address_line2', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{isNepal ? 'Province' : 'State / Province'}</label>
              {isNepal ? (
                <select value={form.state} onChange={(e) => set('state', e.target.value)} className={inputClass}>
                  <option value="">Select province</option>
                  {form.state && !NEPAL_PROVINCES.includes(form.state) && <option value={form.state}>{form.state}</option>}
                  {NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  autoComplete="off"
                  value={form.state}
                  onChange={(e) => set('state', e.target.value)}
                  className={inputClass}
                />
              )}
            </div>
            <div>
              <label className={labelClass}>District</label>
              <input
                type="text"
                autoComplete="off"
                value={form.district}
                onChange={(e) => set('district', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>{isNepal ? 'Municipality / City' : 'City'}</label>
              <input
                type="text"
                autoComplete="off"
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
                className={inputClass}
              />
            </div>
            {isNepal && (
              <div>
                <label className={labelClass}>Ward Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={form.ward_number}
                  onChange={(e) => set('ward_number', e.target.value.replace(/\D/g, ''))}
                  className={inputClass}
                />
              </div>
            )}
            <div>
              <label className={labelClass}>Postal Code</label>
              <input
                type="text"
                autoComplete="off"
                value={form.postal_code}
                onChange={(e) => set('postal_code', e.target.value)}
                className={inputClass}
              />
            </div>
          </Section>

          <Section title="E. Contact Information">
            <div>
              <label className={labelClass}>Official Email</label>
              <input
                type="email"
                autoComplete="off"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="location@company.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Contact Number</label>
              <input
                type="tel"
                autoComplete="off"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                placeholder="+977"
                className={inputClass}
              />
            </div>
          </Section>

          <Section title="F. Effective Dates & Status">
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
                      name="location-status"
                      checked={form.status === s}
                      onChange={() => set('status', s)}
                      className="accent-black w-4 h-4"
                    />
                    {s === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </label>
                ))}
              </div>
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
              {saving ? 'Saving...' : view.editing ? 'Save Changes' : 'Create Location'}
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
            <h2 className="text-xl font-bold text-gray-900">📍 Locations</h2>
            <p className="text-sm text-gray-500">
              {filterName
                ? `Locations of ${filterName}${subs > 0 ? ` and its ${subs} subsidiar${subs === 1 ? 'y' : 'ies'}` : ''}`
                : `All locations${org ? ` in ${org.name}` : ''}`}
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
              <th className="px-6 py-3">Type</th>
              <th className="px-6 py-3">Address</th>
              <th className="px-6 py-3">Timezone</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-6 py-10"><PageLoader className="py-6" /></td>
              </tr>
            ) : locations.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-10 text-center text-gray-500">
                  No locations yet. Click "Create New" to add one.
                </td>
              </tr>
            ) : (
              locations.map((l) => (
                <tr key={l.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-xs text-gray-700">{l.code}</td>
                  <td className="px-6 py-3">
                    <button onClick={() => openEdit(l)} className="text-indigo-600 hover:underline text-left">
                      {l.name}
                    </button>
                    {l.location_group && <div className="text-xs text-gray-500">{l.location_group}</div>}
                  </td>
                  <td className="px-6 py-3 text-gray-700">{l.company.name}</td>
                  <td className="px-6 py-3 text-gray-700">{typeLabel(l.location_type)}</td>
                  <td className="px-6 py-3 text-gray-700">
                    {[l.city, l.district, l.country].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="px-6 py-3 text-gray-700">{l.time_zone}</td>
                  <td className="px-6 py-3">
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        l.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {l.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-3">
                    <div className="flex justify-end">
                      <ActionButtons onEdit={() => openEdit(l)} onDelete={() => handleDelete(l)} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-500 text-right">
          {locations.length} {locations.length === 1 ? 'location' : 'locations'}
        </div>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
