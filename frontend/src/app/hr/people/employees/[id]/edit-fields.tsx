'use client';

import { useEffect, useState } from 'react';
import DatePicker from '@/components/DatePicker';
import { apiClient } from '@/lib/api';
import { COLUMN_FOR } from '../new/form-fields';
import { FieldIcon, hasFieldIcon } from '../new/field-icons';
import { ACCESS_DEFAULTS, ACCESS_KEYS, Field, MIRROR, Option } from '../new/form-shared';

type Row = Record<string, any>;
/** What has been typed so far, by field key. Untouched fields are not in it. */
export type Draft = Record<string, string>;

/** Where a field without its own column is kept in `details`. */
const detailKey = (key: string) => (key === 'work_phone_ext' ? 'work_extension' : key);

/** The saved value of a field, as an input needs it. */
export function savedValue(employee: Row, details: Row, key: string): string {
  const column = COLUMN_FOR[key];
  let value = column ? employee[column] : details[detailKey(key)];
  // The record shows these from elsewhere when they are empty, so the box starts with the same value.
  if (key === 'work_email') value = value || employee.email;
  if (key === 'nin') value = value || employee.id_number;
  if (key === 'division_id') value = value || employee.department?.division_id;
  if (ACCESS_KEYS.includes(key)) value = value ?? ACCESS_DEFAULTS[key];
  if (value === null || value === undefined) return '';
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? value.slice(0, 10) : String(value);
}

/** The update to send: only what was really changed, so everything else stays exactly as saved. */
export function changesFrom(employee: Row, details: Row, draft: Draft): { changes: Row; details: Row | null } {
  const changes: Row = {};
  const next: Row = { ...details };
  let detailsChanged = false;
  for (const [key, typed] of Object.entries(draft)) {
    const value = typed.trim();
    if (value === savedValue(employee, details, key)) continue;
    const column = COLUMN_FOR[key];
    if (column) {
      changes[column] = value || null;
      const mirror = MIRROR.find(([from]) => from === column)?.[1];
      if (mirror) changes[mirror] = value || null;
      continue;
    }
    detailsChanged = true;
    if (value) next[detailKey(key)] = value;
    else delete next[detailKey(key)];
  }
  return { changes, details: detailsChanged ? next : null };
}

/** Choices that come from the company's own data, loaded only while editing. */
export function useCompanyChoices(companyId: string | undefined, active: boolean): Record<string, Option[]> {
  const [orgs, setOrgs] = useState<Row[]>([]);
  const [data, setData] = useState<Record<string, Row[]>>({});
  useEffect(() => {
    if (active) apiClient.getOrganizations().then((r) => setOrgs(r.data)).catch(() => setOrgs([]));
  }, [active]);

  const companies: Row[] = orgs.flatMap((o) => (o.companies || []).map((c: Row) => ({ ...c, organization_id: o.id })));
  const orgId = companies.find((c) => c.id === companyId)?.organization_id;
  useEffect(() => {
    if (!active || !orgId) return;
    let stale = false;
    const load = (p: Promise<{ data: Row[] }>) => p.then((r) => r.data).catch(() => [] as Row[]);
    Promise.all([load(apiClient.getDivisions(orgId)), load(apiClient.getOrgDepartments(orgId)), load(apiClient.getLocations(orgId)), load(apiClient.getJobProfiles(orgId))]).then(
      ([divisions, departments, locations, profiles]) => !stale && setData({ divisions, departments, locations, profiles })
    );
    return () => {
      stale = true;
    };
  }, [active, orgId]);

  // A company may use its own divisions, departments and locations, and those of its parents.
  const owners = new Set<string>();
  for (let c = companies.find((x) => x.id === companyId); c && !owners.has(c.id); c = companies.find((x) => x.id === c!.parent_company_id)) owners.add(c.id);
  const mine = (key: string) => (data[key] || []).filter((x) => owners.has(x.company_id));
  const named = (rows: Row[]) => rows.map((x) => ({ value: x.id, label: x.name }));
  const profiles = (data.profiles || []).filter((p) => p.status !== 'Inactive').map((p) => ({ value: p.title, label: p.title }));
  return {
    company_id: named(companies),
    division_id: named(mine('divisions')),
    department_id: named(mine('departments').filter((x) => !x.parent_id)),
    location: mine('locations').map((x) => ({ value: x.name, label: x.name })),
    // Without job profiles the title is typed.
    ...(profiles.length ? { job_title: profiles } : {}),
  };
}

const box =
  'w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-indigo-400 bg-white shadow-sm text-sm text-gray-800 outline-none ring-2 ring-indigo-100 focus:ring-indigo-400';

/** The same box as on the record, as an input. */
export function EditField({ field: f, value, onChange, note }: { field: Field; value: string; onChange: (value: string) => void; note?: string }) {
  if (f.type === 'check') {
    return (
      <label className="flex items-center gap-2 text-sm text-gray-800">
        <input type="checkbox" className="accent-indigo-600" checked={value === 'yes'} onChange={(e) => onChange(e.target.checked ? 'yes' : 'no')} />
        {f.label}
      </label>
    );
  }
  const label = f.required ? `${f.label}*` : f.label;
  // A saved value that is no longer offered stays selectable, so opening the editor never loses it.
  const options = f.options || [];
  const known = !value || options.some((o) => o.value === value);
  const control =
    f.type === 'date' ? (
      <DatePicker value={value} onChange={onChange} className={box} />
    ) : f.type === 'select' ? (
      <select aria-label={f.label} value={value} onChange={(e) => onChange(e.target.value)} className={box}>
        <option value="">Select</option>
        {!known && <option value={value}>{value}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    ) : f.type === 'area' ? (
      <textarea aria-label={f.label} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={box} />
    ) : (
      <input
        aria-label={f.label}
        type={f.type}
        min={f.type === 'number' ? 0 : undefined}
        step={f.type === 'number' ? 'any' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${box} ${hasFieldIcon(f.name) ? '!pl-10' : ''}`}
      />
    );
  return (
    <div>
      <p className="text-sm text-gray-900 mb-1">{label}</p>
      <div className="flex items-center gap-3">
        <div className="relative flex-1 min-w-0">
          {control}
          <FieldIcon name={f.name} />
        </div>
        {note && <span className="text-xs text-gray-500 whitespace-nowrap">{note}</span>}
      </div>
    </div>
  );
}
