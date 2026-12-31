'use client';

import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import CountryDialog from '@/components/holidays/CountryDialog';
import Flag from '@/components/holidays/Flag';
import ImportDialog from '@/components/holidays/ImportDialog';
import SingleHolidayDialog from '@/components/holidays/SingleHolidayDialog';
import { ErrorText, Modal, primary, secondary, useAssignOptions } from '@/components/holidays/shared';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ALL_COMPANIES, ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import { appliesToText, formatRange, Holiday } from '@/lib/holidays';
import { countryName, STANDARD_YEARS } from '@/lib/standardHolidays';
import { can, useAuthStore } from '@/stores/authStore';

type Open = { kind: 'choose' } | { kind: 'single'; holiday?: Holiday } | { kind: 'country' } | { kind: 'import' } | null;

const thisYear = new Date().getFullYear();
const filter = 'rounded-lg border border-gray-400 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-600';

export default function HolidaysPage() {
  const user = useAuthStore((state) => state.user);
  const selected = useSelectedCompanyId();
  const companyId = selected !== ALL_COMPANIES && !selected.startsWith(ORG_PREFIX) ? selected : null;
  const options = useAssignOptions(companyId);
  const [year, setYear] = useState(thisYear);
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('');
  const [rows, setRows] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState<Open>(null);
  const confirm = useConfirmDialog();

  const years = Array.from(new Set([year, ...STANDARD_YEARS, ...Array.from({ length: 6 }, (_, i) => thisYear - 2 + i)])).sort();

  const load = useCallback(() => {
    if (!companyId) return setRows([]);
    setLoading(true);
    apiClient
      .getHolidays(companyId, year)
      .then((res) => {
        setRows(res.data);
        setError('');
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load holidays')))
      .finally(() => setLoading(false));
  }, [companyId, year]);

  useEffect(load, [load]);
  useEffect(() => {
    setLocation('');
    setCountry('');
    setNotice('');
    setOpen(null);
  }, [companyId]);

  // A location sees its own holidays and the ones everyone has.
  const atLocation = location
    ? rows.filter((h) => !h.targets.length || h.targets.some((t) => t.type === 'location' && t.target_id === location))
    : rows;
  const countries = Array.from(new Set(rows.flatMap((h) => (h.country_code ? [h.country_code] : [])))).sort((a, b) => countryName(a).localeCompare(countryName(b)));
  // A country that is no longer in the list (year changed, last one deleted) filters nothing.
  const chosen = countries.includes(country) ? country : '';
  const shown = chosen ? atLocation.filter((h) => h.country_code === chosen) : atLocation;

  const saved = (message: string, date: string) => {
    setOpen(null);
    setNotice(message);
    const next = Number(date.slice(0, 4));
    if (next === year) load();
    else setYear(next);
  };

  const remove = (h: Holiday) =>
    confirm.confirm(
      {
        title: 'Delete holiday',
        message: h.repeats_yearly ? `"${h.name}" repeats every year. Delete it from all years?` : `Delete "${h.name}"?`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      () =>
        apiClient
          .removeHoliday(h.id)
          .then(() => {
            setNotice('Holiday deleted');
            load();
          })
          .catch((err) => setError(getErrorMessage(err, 'Could not delete the holiday'))),
    );

  const canAdd = can(user, 'HOLIDAYS:CREATE');
  const canEdit = can(user, 'HOLIDAYS:UPDATE');
  const canDelete = can(user, 'HOLIDAYS:DELETE');
  const choice = 'w-full rounded-lg border border-gray-200 p-4 text-left hover:border-indigo-600 hover:bg-indigo-50';

  return (
    <>
    <div className="space-y-4">
      <div>
        <h1 className="header-text text-3xl font-bold">Holidays</h1>
        <p className="mt-1 text-sm text-gray-600">Company and location holidays. Time & Attendance reads this list.</p>
      </div>

      {!companyId ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Choose a company in the top bar to see its holidays.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))} className={filter}>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <select aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)} className={filter}>
              <option value="">Location: All</option>
              {options.locations.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            <select aria-label="Country" value={chosen} onChange={(e) => setCountry(e.target.value)} className={filter}>
              <option value="">All countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>{countryName(c)}</option>
              ))}
            </select>
            <span className="flex-1" />
            {canAdd && (
              <>
                <button type="button" onClick={() => setOpen({ kind: 'choose' })} className={primary}>+ Add holiday</button>
                <button type="button" onClick={() => setOpen({ kind: 'import' })} className={secondary}>Import list</button>
              </>
            )}
          </div>

          {notice && <p role="status" className="rounded-md border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">{notice}</p>}
          <ErrorText>{error}</ErrorText>

          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
            {loading ? (
              <p className="p-6 text-sm text-gray-500">Loading…</p>
            ) : !shown.length ? (
              <p className="p-6 text-sm text-gray-500">No holidays in {year}.</p>
            ) : (
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-gray-600">
                  <tr>
                    {['Date', 'Holiday', 'Country', 'Applies to', ''].map((h) => (
                      <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {shown.map((h) => (
                    <tr key={h.id}>
                      <td className="whitespace-nowrap px-4 py-3 text-gray-700">{formatRange(h.start_date, h.end_date)}</td>
                      <td className="px-4 py-3 text-gray-900">
                        {h.name}
                        {h.repeats_yearly && <span className="ml-2 text-xs text-gray-500">every year</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {h.country_code ? (
                          <span className="flex items-center gap-2 whitespace-nowrap">
                            <Flag code={h.country_code} />
                            {countryName(h.country_code)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700">{appliesToText(h.targets)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {canEdit && (
                          <button type="button" onClick={() => setOpen({ kind: 'single', holiday: h })} className="header-text hover:underline">Edit</button>
                        )}
                        {canDelete && (
                          <button type="button" onClick={() => remove(h)} className="ml-3 text-red-600 hover:underline">Delete</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>

      {open?.kind === 'choose' && (
        <Modal title="Add holiday" onClose={() => setOpen(null)}>
          <button type="button" onClick={() => setOpen({ kind: 'single' })} className={choice}>
            <span className="block font-semibold text-gray-900">Single holiday</span>
            <span className="block text-sm text-gray-600">One holiday, on one date or across several days.</span>
          </button>
          <button type="button" onClick={() => setOpen({ kind: 'country' })} className={choice}>
            <span className="block font-semibold text-gray-900">Add by country</span>
            <span className="block text-sm text-gray-600">Pick countries, then tick their standard holidays.</span>
          </button>
        </Modal>
      )}
      {companyId && open?.kind === 'single' && (
        <SingleHolidayDialog companyId={companyId} holiday={open.holiday} options={options} onClose={() => setOpen(null)} onSaved={saved} />
      )}
      {companyId && open?.kind === 'country' && (
        <CountryDialog companyId={companyId} year={year} options={options} onClose={() => setOpen(null)} onSaved={saved} />
      )}
      {companyId && open?.kind === 'import' && <ImportDialog companyId={companyId} options={options} onClose={() => setOpen(null)} onSaved={saved} />}
      <ConfirmDialog isOpen={confirm.isOpen} options={confirm.options} onConfirm={confirm.handleConfirm} onCancel={confirm.handleCancel} />
    </>
  );
}
