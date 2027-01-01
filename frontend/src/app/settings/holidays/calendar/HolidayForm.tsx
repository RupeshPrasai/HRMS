'use client';

import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import DatePicker from '@/components/DatePicker';
import CountryTags from './CountryTags';
import EmployeeTransfer, { StaffFilter } from './EmployeeTransfer';
import {
  Audience,
  AudienceKey,
  assignedStaff,
  emptyAudience,
  employeeCount,
  EMPLOYMENT_TYPES,
  Holiday,
  PAY_GROUPS,
  StaffMember,
} from './holiday';

interface Option {
  value: string;
  label: string;
}

interface Props {
  organizationId: string;
  holiday?: Holiday;
  staff: StaffMember[];
  onCancel: () => void;
  /** Called with the year of the saved "From" date. */
  onSaved: (year: number) => void;
}

const GREEN = 'text-[#0b5d2e]';

const inputClass =
  'px-3 py-2 border border-gray-400 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5d2e]/30 focus:border-[#0b5d2e]';

const names = (rows: { id: string; name: string }[]): Option[] => rows.map((r) => ({ value: r.id, label: r.name }));
const unique = (values: (string | null | undefined)[]) => Array.from(new Set(values.filter(Boolean) as string[])).sort();

const GROUP_TITLES: Record<AudienceKey, string> = {
  departments: 'Department',
  divisions: 'Division',
  locations: 'Location',
  employment_types: 'Employment Status',
  job_titles: 'Job Title',
  people: 'Specific People',
};
/** The groups shown as their own boxes. Individual people are chosen in the Include / Exclude lists. */
const GROUP_ORDER: AudienceKey[] = ['departments', 'divisions', 'locations', 'employment_types', 'job_titles'];

export default function HolidayForm({ organizationId, holiday, staff, onCancel, onSaved }: Props) {
  const [name, setName] = useState(holiday?.name ?? '');
  const [from, setFrom] = useState(holiday?.date.slice(0, 10) ?? '');
  const [to, setTo] = useState(holiday?.end_date?.slice(0, 10) ?? '');
  const [multiDay, setMultiDay] = useState(!!holiday?.end_date);
  const [country, setCountry] = useState(holiday?.country ?? '');
  const [audience, setAudience] = useState<Audience>(holiday?.audience ?? emptyAudience());
  const [hidden, setHidden] = useState(holiday?.hidden ?? false);

  const [payOn, setPayOn] = useState(!!holiday?.pay);
  const [payMode, setPayMode] = useState<'HOURS' | 'RATE'>(holiday?.pay?.mode ?? 'HOURS');
  // Numbers are kept as text while typing.
  const [rows, setRows] = useState(
    holiday?.pay?.rows?.map((r) => ({ hours: String(r.hours), group: r.group })) ?? [{ hours: '0', group: 'ALL' }]
  );
  const [rate, setRate] = useState(holiday?.pay?.rate ? String(holiday.pay.rate) : '');

  const [departments, setDepartments] = useState<Option[]>([]);
  const [divisions, setDivisions] = useState<Option[]>([]);
  const [locations, setLocations] = useState<Option[]>([]);

  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<AudienceKey | 'teams' | null>(null);
  const [search, setSearch] = useState('');
  const [openPill, setOpenPill] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [transfer, setTransfer] = useState<'include' | 'exclude' | null>(null);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fail = (err: unknown) => setError(getErrorMessage(err, 'Could not load the employee groups'));
    apiClient.getOrgDepartments(organizationId).then((r) => setDepartments(names(r.data))).catch(fail);
    apiClient.getDivisions(organizationId).then((r) => setDivisions(names(r.data))).catch(fail);
    // Employees store the location's name, so that is the value to match.
    apiClient
      .getLocations(organizationId)
      .then((r) => setLocations(unique(r.data.map((l: { name: string }) => l.name)).map((n) => ({ value: n, label: n }))))
      .catch(fail);
  }, [organizationId]);

  useEffect(() => {
    if (!menuOpen && !openPill && !moreOpen) return;
    const closeAll = () => {
      setMenuOpen(false);
      setOpenPill(null);
      setMoreOpen(false);
    };
    // Anything but a dropdown or its button counts as outside, including the empty space beside it.
    const onDown = (e: MouseEvent) => {
      if (!(e.target as Element).closest('[data-dropdown]')) closeAll();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeAll();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    // This page can sit in a frame; a click on the surrounding page only blurs the frame.
    window.addEventListener('blur', closeAll);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', closeAll);
    };
  }, [menuOpen, openPill, moreOpen]);

  const options: Record<AudienceKey, Option[]> = {
    departments,
    divisions,
    locations,
    employment_types: Object.entries(EMPLOYMENT_TYPES).map(([value, label]) => ({ value, label })),
    job_titles: unique(staff.map((e) => e.job_title)).map((t) => ({ value: t, label: t })),
    people: staff.map((e) => ({ value: e.id, label: `${e.first_name} ${e.last_name}` })),
  };

  const toggle = (key: AudienceKey, value: string) =>
    setAudience((a) => ({
      ...a,
      all: false,
      [key]: a[key].includes(value) ? a[key].filter((v) => v !== value) : [...a[key], value],
    }));

  const pills = audience.all
    ? []
    : GROUP_ORDER.flatMap((key) => audience[key].map((value) => ({ key, value, id: `${key}:${value}` })));
  const excluded = audience.excluded ?? [];
  const hasSelection = audience.all || pills.length > 0 || audience.people.length > 0 || excluded.length > 0;
  const labelOf = (key: AudienceKey, value: string) => options[key].find((o) => o.value === value)?.label ?? '…';

  const replaceValue = (key: AudienceKey, from: string, next: string) => {
    setAudience((a) => ({ ...a, [key]: a[key].map((v) => (v === from ? next : v)) }));
    setOpenPill(null);
  };

  const staffFilters: StaffFilter[] = [
    { title: 'Department', key: 'departments' as const, match: (e: StaffMember) => e.department_id },
    { title: 'Division', key: 'divisions' as const, match: (e: StaffMember) => e.department?.division_id },
    { title: 'Location', key: 'locations' as const, match: (e: StaffMember) => e.work_location },
    { title: 'Employment Status', key: 'employment_types' as const, match: (e: StaffMember) => e.employment_type },
    { title: 'Job Title', key: 'job_titles' as const, match: (e: StaffMember) => e.job_title },
  ].map(({ title, key, match }) => ({
    title,
    options: options[key].map((o) => ({ ...o, matches: (e: StaffMember) => match(e) === o.value })),
  }));

  // Pay rows: one status per row, plus an "Everyone Else" row for the remaining employees.
  const STATUSES = Object.keys(PAY_GROUPS).filter((g) => g !== 'ALL' && g !== 'EVERYONE_ELSE');
  const needsStatus = rows.some((r) => r.group === 'ALL' || r.group === '');
  const allUsed = STATUSES.every((g) => rows.some((r) => r.group === g));

  const addRow = () => {
    const others = rows.findIndex((r) => r.group === 'EVERYONE_ELSE');
    if (others < 0) return setRows([...rows, { hours: '0', group: 'EVERYONE_ELSE' }]);
    setRows([...rows.slice(0, others), { hours: '0', group: '' }, ...rows.slice(others)]);
  };

  const removeRow = (index: number) => {
    const left = rows.filter((_, i) => i !== index);
    // "Everyone Else" with nobody else listed is simply all employees.
    setRows(left.length === 1 && left[0].group === 'EVERYONE_ELSE' ? [{ ...left[0], group: 'ALL' }] : left);
  };

  const groupChoices = (index: number) => {
    if (rows[index].group === 'EVERYONE_ELSE') return ['EVERYONE_ELSE'];
    const taken = rows.filter((_, i) => i !== index).map((r) => r.group);
    const free = STATUSES.filter((g) => !taken.includes(g));
    return rows.length === 1 ? [...free, 'ALL'] : free;
  };

  const changeFrom = (value: string) => {
    setFrom(value);
    if (to && to < value) setTo(value);
  };

  const save = async () => {
    if (!name.trim()) return setError('Holiday name is required');
    if (!from) return setError(multiDay ? '"From" date is required' : 'Date is required');
    if (multiDay && !to) return setError('"To" date is required');
    if (multiDay && to < from) return setError('"To" date must not be before "From" date');
    let pay = null;
    if (payOn && payMode === 'HOURS') {
      if (rows.some((r) => r.hours === '' || Number(r.hours) < 0 || Number(r.hours) > 24)) {
        return setError('Holiday hours must be between 0 and 24 per day');
      }
      if (rows.some((r) => !r.group)) return setError('Select an employment status for each holiday hours row');
      pay = { mode: 'HOURS', rows: rows.map((r) => ({ hours: Number(r.hours), group: r.group })) };
    } else if (payOn) {
      if (!(Number(rate) > 0 && Number(rate) <= 10)) return setError('Pay rate multiplier must be between 0 and 10');
      pay = { mode: 'RATE', rate: Number(rate) };
    }

    const payload = {
      name: name.trim(),
      date: from,
      end_date: multiDay ? to : null,
      country: country.trim() || null,
      audience,
      hidden,
      pay,
    };
    try {
      setSaving(true);
      setError('');
      if (holiday) await apiClient.updateHoliday(organizationId, holiday.id, payload);
      else await apiClient.createHoliday(organizationId, payload);
      onSaved(Number(from.slice(0, 4)));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save holiday'));
      setSaving(false);
    }
  };

  const optionList = (key: AudienceKey) => {
    const list = options[key].filter((o) => !audience[key].includes(o.value) && o.label.toLowerCase().includes(search.toLowerCase()));
    return (
      <div className="absolute left-full top-0 ml-1 w-60 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-20">
        {options[key].length > 8 && (
          <input
            className={`${inputClass} mx-2 my-1 w-[calc(100%-1rem)]`}
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        )}
        <div className="max-h-60 overflow-y-auto">
          {list.map((o) => (
            <button
              type="button"
              key={o.value}
              onClick={() => {
                toggle(key, o.value);
                setMenuOpen(false);
                setOpenGroup(null);
              }}
              className="w-full px-3 py-1.5 text-sm text-left text-gray-800 hover:bg-gray-100"
            >
              {o.label}
            </button>
          ))}
          {list.length === 0 && <p className="px-3 py-2 text-sm text-gray-500">Nothing to choose</p>}
        </div>
      </div>
    );
  };

  const groupButton = (key: AudienceKey, arrow = true) => (
    <div key={key} className="relative">
      <button
        type="button"
        onClick={() => {
          setSearch('');
          setOpenGroup((g) => (g === key ? null : key));
        }}
        className={`w-full flex justify-between px-3 py-2 text-sm text-left text-gray-800 hover:bg-gray-100 ${openGroup === key ? 'bg-gray-100' : ''}`}
      >
        {GROUP_TITLES[key]}
        {arrow && <span aria-hidden>▸</span>}
      </button>
      {openGroup === key && optionList(key)}
    </div>
  );

  const radio = (mode: 'HOURS' | 'RATE', label: string) => (
    <label className="flex items-center gap-2 text-sm font-medium text-gray-900">
      <input type="radio" className="accent-[#0b5d2e] w-4 h-4" checked={payMode === mode} onChange={() => setPayMode(mode)} />
      {label}
    </label>
  );

  return (
    <div className="p-8">
      <button onClick={onCancel} className="text-xs text-gray-600 hover:underline mb-2">
        ‹ Holidays
      </button>
      <h1 className={`text-3xl font-bold ${GREEN} mb-6`}>{holiday ? 'Edit a Holiday' : 'Add a Holiday'}</h1>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 divide-y divide-gray-200">
        <section className="space-y-5 pb-8">
          <div>
            <label className="block text-xs font-medium text-gray-800 mb-1">Holiday Name*</label>
            <input className={`${inputClass} w-full max-w-xs`} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <span className="block mb-1 text-xs font-medium text-gray-800">{multiDay ? 'From*' : 'Date*'}</span>
              <DatePicker value={from} onChange={changeFrom} className={`${inputClass} w-48`} />
            </div>
            {multiDay && (
              <>
                <span className="pb-2 text-gray-500">-</span>
                <div>
                  <span className="block mb-1 text-xs font-medium text-gray-800">To*</span>
                  <DatePicker value={to} min={from || undefined} onChange={setTo} className={`${inputClass} w-48`} />
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                if (!multiDay) setTo(from);
                setMultiDay(!multiDay);
              }}
              className="pb-2 ml-1 text-xs text-[#1e40af] hover:underline"
            >
              {multiDay ? 'Just one day?' : 'More than one day?'}
            </button>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-800 mb-1">
              Country Tags{' '}
              <span className="text-gray-500" title="Choose one or more countries. Leave empty for all countries.">ⓘ</span>
            </label>
            <CountryTags value={country} onChange={setCountry} />
          </div>
        </section>

        <section className="py-6">
          <h2 className={`text-sm font-semibold ${GREEN}`}>Who is this holiday for?</h2>
          <p className="text-xs text-gray-800 mt-1">
            Assigned Employees: <span className="text-[#1e40af]">{employeeCount(assignedStaff(audience, staff).length)}</span>
          </p>
          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-2">
              {audience.all && (
                <div className="flex items-center w-48 border border-gray-400 rounded-md text-sm bg-white">
                  <span className="flex-1 px-3 py-2">All Employees</span>
                  <button type="button" onClick={() => setAudience({ ...audience, all: false })} aria-label="Remove All Employees" className="px-3 text-gray-600 hover:text-gray-900">
                    ×
                  </button>
                </div>
              )}

              {pills.map((pill) => (
                <div key={pill.id} data-dropdown className="relative flex items-center w-48 border border-gray-400 rounded-md text-sm bg-white">
                  <span className="flex-1 min-w-0 truncate px-3 py-2" title={`${GROUP_TITLES[pill.key]}: ${labelOf(pill.key, pill.value)}`}>
                    {labelOf(pill.key, pill.value)}
                  </span>
                  <button type="button" onClick={() => toggle(pill.key, pill.value)} aria-label={`Remove ${labelOf(pill.key, pill.value)}`} className="px-2 text-gray-600 hover:text-gray-900">
                    ×
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setMoreOpen(false);
                      setOpenPill((o) => (o === pill.id ? null : pill.id));
                    }}
                    aria-label={`Change ${GROUP_TITLES[pill.key]}`}
                    className="px-2.5 border-l border-gray-300 text-gray-600 self-stretch"
                  >
                    ▾
                  </button>
                  {openPill === pill.id && (
                    <div className="absolute left-0 top-full mt-1 w-full max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-md shadow-lg py-1 z-20">
                      {options[pill.key]
                        .filter((o) => o.value === pill.value || !audience[pill.key].includes(o.value))
                        .map((o) => (
                          <button
                            type="button"
                            key={o.value}
                            onClick={() => replaceValue(pill.key, pill.value, o.value)}
                            className={`w-full px-3 py-1.5 text-left text-gray-800 hover:bg-gray-100 ${o.value === pill.value ? 'bg-gray-100' : ''}`}
                          >
                            {o.label}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ))}

              {!audience.all && (
                <div data-dropdown className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPill(null);
                      setMoreOpen(false);
                      setOpenGroup(null);
                      setMenuOpen((o) => !o);
                    }}
                    aria-label="Add who this holiday is for"
                    className={
                      pills.length
                        ? 'w-11 h-9 rounded-full border border-gray-400 bg-white text-lg text-gray-800 hover:bg-gray-100'
                        : `${inputClass} w-48 flex justify-between items-center`
                    }
                  >
                    {pills.length ? (
                      '⊕'
                    ) : (
                      <>
                        -Select- <span aria-hidden className="pl-3 border-l border-gray-300">▾</span>
                      </>
                    )}
                  </button>
                  {menuOpen && (
                    <div className="absolute left-0 top-full mt-1 w-52 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-10">
                    {(['departments', 'divisions', 'locations'] as const).map((k) => groupButton(k))}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setOpenGroup((g) => (g === 'teams' ? null : 'teams'))}
                        className={`w-full flex justify-between px-3 py-2 text-sm text-left text-gray-800 hover:bg-gray-100 ${openGroup === 'teams' ? 'bg-gray-100' : ''}`}
                      >
                        Teams <span aria-hidden>▸</span>
                      </button>
                      {openGroup === 'teams' && (
                        <p className="absolute left-full top-0 ml-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg px-3 py-2 text-sm text-gray-500 z-20">
                          No teams have been set up
                        </p>
                      )}
                    </div>
                    {(['employment_types', 'job_titles'] as const).map((k) => groupButton(k))}
                      <div className="border-t border-gray-200 my-1" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setTransfer('include');
                        }}
                        className="w-full px-3 py-2 text-sm text-left text-gray-800 hover:bg-gray-100"
                      >
                        Specific People
                      </button>
                      <div className="border-t border-gray-200 my-1" />
                      <button
                        type="button"
                        onClick={() => {
                          setAudience({ ...emptyAudience(), all: true, excluded });
                          setMenuOpen(false);
                        }}
                        className="w-full px-3 py-2 text-sm text-left text-gray-800 hover:bg-gray-100"
                      >
                        All Employees
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {(
              [
                { kind: 'include', word: 'Included', ids: audience.people },
                { kind: 'exclude', word: 'Excluded', ids: excluded },
              ] as const
            )
              .filter((group) => group.ids.length > 0)
              .map((group) => {
                const text = `${group.ids.length} ${group.word} Employee${group.ids.length === 1 ? '' : 's'}`;
                return (
                  <div key={group.kind} className="flex items-center gap-3 mt-2">
                    <span className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-gray-100 text-xs text-gray-900">
                      {text}
                      <button
                        type="button"
                        onClick={() =>
                          setAudience((a) => ({ ...a, [group.kind === 'include' ? 'people' : 'excluded']: [] }))
                        }
                        aria-label={`Remove ${text}`}
                        className="w-3.5 h-3.5 rounded-full bg-gray-900 text-white text-[10px] leading-none flex items-center justify-center"
                      >
                        ×
                      </button>
                    </span>
                    <button
                      type="button"
                      onClick={() => setTransfer(group.kind)}
                      aria-label={`Edit ${text}`}
                      className="px-2 py-1 rounded-md border border-transparent text-xs text-gray-800 hover:border-[#0b5d2e]"
                    >
                      Edit
                    </button>
                  </div>
                );
              })}

            {hasSelection && (
              <div data-dropdown className="relative block w-fit mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setOpenPill(null);
                    setMoreOpen((o) => !o);
                  }}
                  className="text-xs text-[#1e40af] hover:underline"
                >
                  More options ▾
                </button>
                {moreOpen && (
                  <div className="absolute left-0 top-full mt-1 w-44 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-10">
                    {(['include', 'exclude'] as const).map((kind) => (
                      <button
                        type="button"
                        key={kind}
                        onClick={() => {
                          setMoreOpen(false);
                          setTransfer(kind);
                        }}
                        className="w-full px-3 py-2 text-xs text-left text-gray-800 hover:bg-gray-100"
                      >
                        {kind === 'include' ? 'Include Employees' : 'Exclude Employees'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {transfer && (
            <EmployeeTransfer
              title={transfer === 'include' ? 'Include Employees' : 'Exclude Employees'}
              staff={assignedStaff({ ...emptyAudience(), all: true }, staff)}
              filters={staffFilters}
              value={transfer === 'include' ? audience.people : excluded}
              onClose={() => setTransfer(null)}
              onSave={(ids) => {
                // A person is either included or excluded, never both: the latest choice wins.
                setAudience((a) =>
                  transfer === 'include'
                    ? { ...a, people: ids, excluded: (a.excluded ?? []).filter((id) => !ids.includes(id)) }
                    : { ...a, excluded: ids, people: a.people.filter((id) => !ids.includes(id)) }
                );
                setTransfer(null);
              }}
            />
          )}
        </section>

        <section className="pt-6">
          <h2 className={`text-sm font-semibold ${GREEN}`}>Holiday Options</h2>
          <p className="text-xs text-gray-700 mt-1">Determine who can see this holiday and how pay should be handled.</p>

          <p className="text-xs font-semibold text-gray-900 mt-4">Hide This Holiday</p>
          <label className="flex items-center gap-2 text-xs text-gray-800 mt-1">
            <input type="checkbox" className="accent-[#0b5d2e] w-4 h-4" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
            Only show this holiday in Who&apos;s Out to the people it&apos;s assigned to.
          </label>

          <p className="text-xs font-semibold text-gray-900 mt-4">Holiday Pay</p>
          <label className="flex items-center gap-2 text-xs text-gray-800 mt-1">
            <input type="checkbox" className="accent-[#0b5d2e] w-4 h-4" checked={payOn} onChange={(e) => setPayOn(e.target.checked)} />
            Add holiday hours or set a special pay rate multiplier for this holiday?
          </label>

          {payOn && (
            <div className="ml-6 mt-3 space-y-3">
              {radio('HOURS', 'Employees receive the following holiday hours for this holiday')}
              {payMode === 'HOURS' && (
                <div className="ml-6 space-y-2">
                  {rows.map((row, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2 text-sm text-gray-800">
                      <input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        className={`${inputClass} w-24`}
                        value={row.hours}
                        onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, hours: e.target.value } : r)))}
                        aria-label="Hours per day"
                      />
                      hours per day for
                      <select
                        className={`${inputClass} w-44`}
                        value={row.group}
                        onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, group: e.target.value } : r)))}
                      >
                        {row.group === '' && <option value="">-Select-</option>}
                        {groupChoices(i).map((value) => (
                          <option key={value} value={value}>{PAY_GROUPS[value]}</option>
                        ))}
                      </select>
                      {rows.length > 1 && (
                        <button type="button" onClick={() => removeRow(i)} aria-label="Remove" className="px-1 text-lg text-gray-600 hover:text-gray-900">
                          ×
                        </button>
                      )}
                      {i === rows.length - 1 && !allUsed && (
                        <span className="relative group">
                          <button
                            type="button"
                            onClick={addRow}
                            disabled={needsStatus}
                            aria-label="Add another"
                            className="text-lg text-gray-600 hover:text-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            ⊕
                          </button>
                          {needsStatus && (
                            <span
                              role="tooltip"
                              className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-52 rounded-md bg-gray-900 px-3 py-2 text-center text-xs font-medium text-white z-30"
                            >
                              You must first select an employment status.
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {radio('RATE', 'Employees receive the following pay rate for any hours worked on this holiday')}
              {payMode === 'RATE' && (
                <div className="ml-6">
                  <p className="text-xs text-gray-500 mb-1">Only applies to hourly employees</p>
                  <div className="flex items-center gap-2 text-sm text-gray-800">
                    <input type="number" min={0} max={10} step={0.25} className={`${inputClass} w-24`} value={rate} onChange={(e) => setRate(e.target.value)} aria-label="Pay rate multiplier" />
                    x the normal base rate
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {error && <p className="text-sm text-red-600 mt-4 text-right">{error}</p>}
      <div className="flex justify-end items-center gap-6 mt-6">
        <button onClick={onCancel} disabled={saving} className="text-sm text-[#1e40af] hover:underline disabled:opacity-50">
          Cancel
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="px-7 py-2.5 rounded-full text-sm font-semibold text-white bg-[#0b5d2e] hover:bg-[#094a25] disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}
