'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useAttendanceScope } from '@/lib/attendance';
import { addDays, todayText } from '@/lib/shifts';
import DataTable from '@/components/DataTable';
import DeviceWarnings from '@/components/DeviceWarnings';
import Link from 'next/link';
import { monthRange, MonthPicker, showDate, useCalendarMode } from '@/components/DatePicker';
import { downloadCsv } from './csv';
import { button, dayRows, field, hours, overtimeTotal, useMonth } from './shared';

const times = (count: number, minutes: number) => (count ? `${count} (${hours(minutes)})` : '—');

export default function MonthlyAttendancePage() {
  // Reading the address needs a Suspense boundary for the production build.
  return (
    <Suspense>
      <MonthlyReport />
    </Suspense>
  );
}

function MonthlyReport() {
  const router = useRouter();
  const params = useSearchParams();
  const { companyId, error: scopeError, hint } = useAttendanceScope();
  const [calendar] = useCalendarMode();
  // The month and filters live in the address, so coming back from a person keeps them.
  const [date, setDate] = useState(() => params.get('date') ?? todayText());
  const [search, setSearch] = useState(() => params.get('q') ?? '');
  const [department, setDepartment] = useState(() => params.get('department') ?? '');
  const [onlyCheck, setOnlyCheck] = useState(() => params.get('check') === '1');

  // A month of whichever calendar is chosen.
  const { start, end } = monthRange(calendar, date);

  const { people, loading, error, noRules } = useMonth(companyId, start, end);

  // Departments differ between companies.
  const previousCompany = useRef(companyId);
  useEffect(() => {
    if (previousCompany.current && previousCompany.current !== companyId) setDepartment('');
    previousCompany.current = companyId;
  }, [companyId]);

  const query = new URLSearchParams({ date, ...(search && { q: search }), ...(department && { department }), ...(onlyCheck && { check: '1' }) }).toString();
  useEffect(() => {
    router.replace(`/hr/time-attendance/monthly?${query}`, { scroll: false });
  }, [router, query]);

  const term = search.trim().toLowerCase();
  const shown = people.filter((p) => (!term || `${p.name} ${p.code}`.toLowerCase().includes(term)) && (!department || p.department === department) && (!onlyCheck || p.to_check > 0));
  const departments = Array.from(new Set(people.flatMap((p) => (p.department ? [p.department] : [])))).sort();
  const toCheck = people.filter((p) => p.to_check > 0).length;
  const running = end >= todayText();

  // The files hold what the filters show.
  const exportSummary = () =>
    downloadCsv(`attendance-summary-${start}-to-${end}.csv`, [
      ['Code', 'Name', 'Department', 'Scheduled days', 'Present', 'Absent', 'Leave', 'Holidays', 'Days off', 'Unrostered days worked', 'Times late', 'Late minutes', 'Times left early', 'Early minutes', 'Worked hours', 'Expected hours', 'Daily overtime hours', 'Weekly overtime hours', 'Holiday hours', 'Day-off hours', 'Days to check', 'Days awaiting data'],
      ...shown.map((p) => [p.code, p.name, p.department ?? '', p.scheduled, p.present, p.absent, p.leave, p.holidays, p.days_off, p.unrostered_worked, p.late_count, p.late_minutes, p.left_early_count, p.left_early_minutes, (p.worked_minutes / 60).toFixed(2), (p.expected_minutes / 60).toFixed(2), ...[p.overtime_daily, p.overtime_weekly, p.overtime_holiday, p.overtime_day_off].map((m) => (m / 60).toFixed(2)), p.to_check, p.awaiting]),
    ]);
  const exportDays = () => downloadCsv(`attendance-days-${start}-to-${end}.csv`, dayRows(calendar, shown));

  return (
    <div className="p-8 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Monthly attendance</h1>
          <p className="text-gray-600 mt-1">
            {showDate(calendar, start)} to {showDate(calendar, end)}
            {running && ', counted up to today'}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous month" className={button} onClick={() => setDate(addDays(start, -1))}>←</button>
          <MonthPicker value={start} onChange={setDate} />
          <button type="button" aria-label="Next month" className={button} onClick={() => setDate(addDays(end, 1))}>→</button>
        </div>
      </div>

      {((!companyId && hint) || scopeError || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{scopeError || error || hint}</div>
      )}
      <DeviceWarnings companyId={companyId} />
      {noRules && (
        <p className="text-sm text-gray-600">
          Overtime is not being counted yet. <Link href="/settings/time-attendance/policies?tab=attendance" className="font-semibold text-indigo-600 underline">Set the overtime rules</Link>.
        </p>
      )}
      {toCheck > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {toCheck} {toCheck === 1 ? 'person has' : 'people have'} days to check. A day with a missing punch counts as present, with no hours until it is corrected. Punches timed by a wrong device clock are also listed.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or code" aria-label="Search employee" className={`${field} w-64`} />
        <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department" className={field}>
          <option value="">Department: any</option>
          {departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={onlyCheck} onChange={(e) => setOnlyCheck(e.target.checked)} />
          Only days to check
        </label>
        <div className="ml-auto flex gap-2">
          <button type="button" className={button} disabled={!shown.length} onClick={exportSummary}>Export summary</button>
          <button type="button" className={button} disabled={!shown.length} onClick={exportDays}>Export day by day</button>
        </div>
      </div>

      <DataTable
        rows={shown}
        rowKey={(p) => p.id}
        loading={loading}
        empty={!companyId ? 'Choose a company in the top bar.' : people.length ? 'No one matches.' : 'No shifts or punches in this month.'}
        onRowClick={(p) => router.push(`/hr/time-attendance/monthly/${p.id}?${query}`)}
        columns={[
          {
            header: 'Employee',
            sortValue: (p) => p.name,
            cell: (p) => (
              <>
                <div className="font-semibold text-gray-900">{p.name}</div>
                <div className="text-xs text-gray-500">{p.code}{p.department && ` · ${p.department}`}</div>
              </>
            ),
          },
          { header: 'Scheduled', sortValue: (p) => String(p.scheduled), cell: (p) => p.scheduled },
          { header: 'Present', sortValue: (p) => String(p.present), cell: (p) => p.present },
          { header: 'Absent', sortValue: (p) => String(p.absent), cell: (p) => (p.absent ? <span className="font-semibold text-red-700">{p.absent}</span> : 0) },
          { header: 'Leave', sortValue: (p) => String(p.leave), cell: (p) => p.leave },
          { header: 'Holidays / off', cell: (p) => `${p.holidays} / ${p.days_off}` },
          { header: 'Late', sortValue: (p) => String(p.late_minutes), cell: (p) => times(p.late_count, p.late_minutes) },
          { header: 'Left early', sortValue: (p) => String(p.left_early_minutes), cell: (p) => times(p.left_early_count, p.left_early_minutes) },
          {
            header: 'Worked',
            sortValue: (p) => String(p.worked_minutes),
            className: 'whitespace-nowrap',
            cell: (p) => (
              <>
                {hours(p.worked_minutes)}
                <div className="text-xs text-gray-500">of {hours(p.expected_minutes)}</div>
              </>
            ),
          },
          {
            header: 'Overtime',
            sortValue: (p) => String(overtimeTotal(p)).padStart(6, '0'),
            cell: (p) => (overtimeTotal(p) ? hours(overtimeTotal(p)) : '—'),
          },
          { header: 'To check', sortValue: (p) => String(p.to_check), cell: (p) => (p.to_check ? <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">{p.to_check}</span> : '—') },
        ]}
      />

    </div>
  );
}
