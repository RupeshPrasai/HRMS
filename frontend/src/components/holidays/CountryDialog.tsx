'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { formatRange, HolidayInput } from '@/lib/holidays';
import { loadStandardHolidays, STANDARD_YEARS, StandardCountry } from '@/lib/standardHolidays';
import Flag from './Flag';
import { AssignTo, ErrorText, Modal, People, field, primary, secondary, toAssignment, toTargets } from './shared';

interface Props {
  companyId: string;
  year: number;
  options: People;
  onClose: () => void;
  onSaved: (message: string, date: string) => void;
}

/** Step 1 chooses countries; step 2 ticks their holidays and says who gets them. */
export default function CountryDialog({ companyId, year: listYear, options, onClose, onSaved }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [codes, setCodes] = useState<string[]>([]);
  const [year, setYear] = useState(STANDARD_YEARS.includes(listYear) ? listYear : STANDARD_YEARS[0]);
  const [countries, setCountries] = useState<StandardCountry[]>([]);
  const [search, setSearch] = useState('');
  // Ticked by default, so only the unticked ones are kept. This survives going back.
  const [unticked, setUnticked] = useState<string[]>([]);
  const [assignment, setAssignment] = useState(() => toAssignment());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let current = true;
    setCountries([]);
    loadStandardHolidays(year)
      .then((list) => current && setCountries(list))
      .catch(() => current && setError('Could not load the holiday list'));
    return () => {
      current = false;
    };
  }, [year]);

  const groups = useMemo(() => countries.filter((c) => codes.includes(c.code)), [countries, codes]);
  const found = countries.filter((c) => `${c.name} ${c.code}`.toLowerCase().includes(search.trim().toLowerCase()));
  const ticked = groups.flatMap((g) => g.holidays.filter((h) => !unticked.includes(h.key)).map((h) => ({ ...h, country: g.code })));

  const save = async () => {
    const targets = toTargets(assignment);
    if (!targets) return setError('Choose who the holidays apply to.');
    const unique = new Map<string, HolidayInput>(
      ticked.map((h) => [
        h.key,
        { name: h.name.slice(0, 120), start_date: h.date, end_date: h.end, source: 'standard', country_code: h.country, targets },
      ]),
    );
    setSaving(true);
    setError('');
    try {
      const { data } = await apiClient.addHolidays(companyId, [...unique.values()]);
      onSaved(`${data.added} holiday${data.added === 1 ? '' : 's'} added${data.skipped ? `, ${data.skipped} already there` : ''}`, `${year}-01-01`);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not add the holidays'));
      setSaving(false);
    }
  };

  const steps = (
    <p className="text-sm font-semibold text-gray-400">
      <span className={step === 1 ? 'header-text' : ''}>1 Choose countries</span> › <span className={step === 2 ? 'header-text' : ''}>2 Select holidays and assign</span>
    </p>
  );

  return (
    <Modal
      wide
      title="Add by country"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondary}>Cancel</button>
          {step === 1 ? (
            <button type="button" disabled={!codes.length} onClick={() => setStep(2)} className={primary}>Next: load holidays</button>
          ) : (
            <>
              <button type="button" onClick={() => setStep(1)} className={secondary}>Back</button>
              <button type="button" disabled={saving || !ticked.length} onClick={save} className={primary}>
                {saving ? 'Adding…' : `Add ${ticked.length} holiday${ticked.length === 1 ? '' : 's'}`}
              </button>
            </>
          )}
        </>
      }
    >
      {steps}
      {step === 1 ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              Year
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm font-normal outline-none focus:ring-2 focus:ring-indigo-600">
                {STANDARD_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </label>
            <input aria-label="Search countries" placeholder="Search countries" value={search} onChange={(e) => setSearch(e.target.value)} className={`${field} flex-1`} />
          </div>
          {codes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold text-gray-700">Selected ({codes.length}):</span>
              {groups.map((c) => (
                <button key={c.code} type="button" aria-label={`Remove ${c.name}`} onClick={() => setCodes(codes.filter((x) => x !== c.code))} className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-gray-800">
                  <Flag code={c.code} />
                  {c.name} ✕
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {found.map((c) => {
              const on = codes.includes(c.code);
              return (
                <label key={c.code} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${on ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200'}`}>
                  <Flag code={c.code} className="!w-8 !leading-6" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gray-900">{c.name} ({c.code})</span>
                    <span className="block text-xs text-gray-500">
                      {c.holidays.length} standard holidays{c.fixedOnly ? ', fixed dates only' : ''}
                    </span>
                  </span>
                  <input type="checkbox" checked={on} onChange={() => setCodes(on ? codes.filter((x) => x !== c.code) : [...codes, c.code])} />
                </label>
              );
            })}
          </div>
          {!countries.length && !error && <p className="text-sm text-gray-500">Loading countries…</p>}
          {countries.length > 0 && !found.length && <p className="text-sm text-gray-500">No country matches.</p>}
          <ErrorText>{error}</ErrorText>
        </>
      ) : (
        <>
          <p className="text-sm text-gray-600">Holidays for {year}. Check them against the official list before relying on them.</p>
          {groups.map((g) => {
            const keys = g.holidays.map((h) => h.key);
            const on = keys.filter((k) => !unticked.includes(k)).length;
            return (
              <div key={g.code} className="rounded-lg border border-gray-200">
                <div className="flex justify-between bg-gray-50 px-3 py-2 text-sm">
                  <span className="flex items-center gap-2 font-bold text-gray-900">
                    <Flag code={g.code} />
                    {g.name}
                  </span>
                  <span className="text-gray-500">
                    {on} selected ·{' '}
                    <button
                      type="button"
                      className="header-text hover:underline"
                      onClick={() => setUnticked(on === keys.length ? [...unticked, ...keys] : unticked.filter((k) => !keys.includes(k)))}
                    >
                      Select {on === keys.length ? 'none' : 'all'}
                    </button>
                  </span>
                </div>
                {g.fixedOnly && (
                  <p className="border-t border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    No full list for {year}. Only fixed-date holidays are shown: add Dashain, Tihar and other moon-based festivals yourself.
                  </p>
                )}
                {g.holidays.map((h) => {
                  const checked = !unticked.includes(h.key);
                  return (
                    <label key={h.key} className="flex items-center gap-3 border-t border-gray-100 px-3 py-1.5 text-sm">
                      <input type="checkbox" checked={checked} onChange={() => setUnticked(checked ? [...unticked, h.key] : unticked.filter((k) => k !== h.key))} />
                      <span className="w-32 shrink-0 text-gray-600">{formatRange(h.date, h.end)}</span>
                      <span className={checked ? 'text-gray-900' : 'text-gray-400 line-through'}>{h.name}</span>
                    </label>
                  );
                })}
              </div>
            );
          })}
          <AssignTo value={assignment} onChange={setAssignment} options={options} />
          <ErrorText>{error}</ErrorText>
        </>
      )}
    </Modal>
  );
}
