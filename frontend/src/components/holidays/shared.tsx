'use client';

import { ReactNode, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import type { HolidayTarget } from '@/lib/holidays';

export const field = 'w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';
export const primary = 'rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40';
export const secondary = 'rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50';

export function Modal({ title, wide, onClose, footer, children }: { title: string; wide?: boolean; onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div role="dialog" aria-label={title} className={`flex max-h-[92vh] w-full flex-col rounded-xl bg-white shadow-2xl ${wide ? 'max-w-2xl' : 'max-w-xl'}`}>
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="text-gray-600 hover:text-gray-900">✕</button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-gray-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export const ErrorText = ({ children }: { children: string }) =>
  children ? <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p> : null;

export interface Option {
  id: string;
  name: string;
}

export interface People {
  locations: Option[];
  departments: Option[];
  employees: Option[];
  error: string;
}

/** What a holiday of this company can be assigned to. */
export function useAssignOptions(companyId: string | null): People {
  const [options, setOptions] = useState<People>({ locations: [], departments: [], employees: [], error: '' });
  useEffect(() => {
    if (!companyId) return;
    let current = true;
    setOptions({ locations: [], departments: [], employees: [], error: '' });
    // Lists can include parent companies' rows; only this company's can be assigned.
    const own = <T extends { company_id?: string | null }>(rows: T[]) => rows.filter((r) => r.company_id === companyId);
    Promise.all([
      apiClient.getOrganizations().then((res) => apiClient.getLocations(res.data[0].id, companyId)),
      apiClient.getDepartments(companyId),
      apiClient.getEmployees(companyId),
    ])
      .then(([l, d, e]) => {
        if (!current) return;
        const people = own(e.data as { id: string; company_id: string; first_name: string; last_name: string }[]);
        setOptions({
          locations: own(l.data as (Option & { company_id: string })[]),
          departments: own(d.data as (Option & { company_id: string })[]),
          employees: people.map((p) => ({ id: p.id, name: `${p.first_name} ${p.last_name}` })),
          error: '',
        });
      })
      .catch((err) => current && setOptions((o) => ({ ...o, error: getErrorMessage(err, 'Could not load locations and people') })));
    return () => {
      current = false;
    };
  }, [companyId]);
  return options;
}

export interface Assignment {
  mode: 'all' | 'location' | 'selected';
  locationId: string;
  departments: string[];
  employees: string[];
}

export function toAssignment(targets: HolidayTarget[] = []): Assignment {
  const of = (type: string) => targets.filter((t) => t.type === type).map((t) => t.target_id);
  const [locations, departments, employees] = [of('location'), of('department'), of('employee')];
  const mode = !targets.length ? 'all' : locations.length === 1 && targets.length === 1 ? 'location' : 'selected';
  // Several locations only come from an import; keep them when editing.
  return { mode, locationId: locations[0] ?? '', departments, employees: mode === 'selected' ? [...employees, ...locations.map((l) => `location:${l}`)] : employees };
}

/** The targets to save, or null when the choice is not finished. */
export function toTargets(a: Assignment): HolidayTarget[] | null {
  if (a.mode === 'all') return [];
  if (a.mode === 'location') return a.locationId ? [{ type: 'location', target_id: a.locationId }] : null;
  const targets: HolidayTarget[] = [
    ...a.departments.map((id) => ({ type: 'department' as const, target_id: id })),
    ...a.employees.map((id) =>
      id.startsWith('location:') ? { type: 'location' as const, target_id: id.slice(9) } : { type: 'employee' as const, target_id: id },
    ),
  ];
  return targets.length ? targets : null;
}

function Checklist({ title, options, chosen, onChange }: { title: string; options: Option[]; chosen: string[]; onChange: (ids: string[]) => void }) {
  const [search, setSearch] = useState('');
  const shown = options.filter((o) => o.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <fieldset className="min-w-0 rounded-lg border border-gray-200 p-2">
      <legend className="px-1 text-xs font-semibold text-gray-600">
        {title} ({options.filter((o) => chosen.includes(o.id)).length} chosen)
      </legend>
      <input aria-label={`Search ${title.toLowerCase()}`} placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className={`${field} mb-2`} />
      <div className="max-h-36 overflow-y-auto">
        {shown.map((o) => (
          <label key={o.id} className="flex items-center gap-2 px-1 py-1 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={chosen.includes(o.id)}
              onChange={(e) => onChange(e.target.checked ? [...chosen, o.id] : chosen.filter((id) => id !== o.id))}
            />
            <span className="truncate">{o.name}</span>
          </label>
        ))}
        {!shown.length && <p className="px-1 py-1 text-sm text-gray-500">None found.</p>}
      </div>
    </fieldset>
  );
}

export function AssignTo({ value, onChange, options }: { value: Assignment; onChange: (a: Assignment) => void; options: People }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-gray-700">
        Applies to
        <select value={value.mode} onChange={(e) => onChange({ ...value, mode: e.target.value as Assignment['mode'] })} className={`${field} mt-1 font-normal`}>
          <option value="all">Everyone in the company</option>
          <option value="location">One location</option>
          <option value="selected">Selected departments and employees</option>
        </select>
      </label>
      {value.mode === 'location' && (
        <select aria-label="Location" value={value.locationId} onChange={(e) => onChange({ ...value, locationId: e.target.value })} className={field}>
          <option value="">Choose a location</option>
          {options.locations.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      )}
      {value.mode === 'selected' && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Checklist title="Departments" options={options.departments} chosen={value.departments} onChange={(departments) => onChange({ ...value, departments })} />
          <Checklist title="Employees" options={options.employees} chosen={value.employees} onChange={(employees) => onChange({ ...value, employees })} />
        </div>
      )}
      <ErrorText>{options.error}</ErrorText>
    </div>
  );
}
