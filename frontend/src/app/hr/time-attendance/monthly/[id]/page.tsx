'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useAttendanceScope } from '@/lib/attendance';
import { addDays, todayText } from '@/lib/shifts';
import DataTable from '@/components/DataTable';
import { monthRange, MonthPicker, showDate, useCalendarMode } from '@/components/DatePicker';
import { downloadCsv } from '../csv';
import MonthCalendar from '../month-calendar';
import { button, dayRows, hours, marks, STATUS, STATUS_TONE, useMonth } from '../shared';

export default function EmployeeMonthPage() {
  // Reading the address needs a Suspense boundary for the production build.
  return (
    <Suspense>
      <EmployeeMonth />
    </Suspense>
  );
}

function EmployeeMonth() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const { companyId, error: scopeError, hint } = useAttendanceScope();
  const [calendar] = useCalendarMode();
  const [date, setDate] = useState(() => params.get('date') ?? todayText());
  const [view, setView] = useState<'calendar' | 'list'>('calendar');

  const { start, end } = monthRange(calendar, date);
  const { people, loading, error } = useMonth(companyId, start, end);
  const person = people.find((p) => p.id === id);

  // Back to the report with its filters, on the month now showing.
  const back = new URLSearchParams(params.toString());
  back.set('date', date);

  const totals: [string, string | number][] = person
    ? [
        ['Scheduled', person.scheduled],
        ['Present', person.present],
        ['Absent', person.absent],
        ['Leave', person.leave],
        ['Late', person.late_count ? `${person.late_count} (${hours(person.late_minutes)})` : 0],
        ['Left early', person.left_early_count ? `${person.left_early_count} (${hours(person.left_early_minutes)})` : 0],
        ['Worked', hours(person.worked_minutes)],
        ['Expected', hours(person.expected_minutes)],
        ['To check', person.to_check],
        ['Awaiting data', person.awaiting],
        ['Daily overtime', hours(person.overtime_daily)],
        ['Weekly overtime', hours(person.overtime_weekly)],
        ['Holiday work', hours(person.overtime_holiday)],
        ['Day-off work', hours(person.overtime_day_off)],
      ]
    : [];

  return (
    <div className="p-8 space-y-4">
      <Link href={`/hr/time-attendance/monthly?${back}`} className="text-sm font-semibold text-indigo-600 hover:underline">← Monthly report</Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">{person?.name ?? 'Employee attendance'}</h1>
          <p className="text-gray-600 mt-1">
            {person && `${person.code}${person.department ? ` · ${person.department}` : ''} · `}
            {showDate(calendar, start)} to {showDate(calendar, end)}
            {end >= todayText() && ', counted up to today'}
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

      {!person ? (
        <p className="text-sm text-gray-600">{loading ? 'Loading…' : companyId && !error ? 'No shifts or punches for this person in this month.' : ''}</p>
      ) : (
        <>
          <div className="grid grid-cols-3 lg:grid-cols-7 gap-2">
            {totals.map(([label, value]) => (
              <div key={label} className="rounded-lg border border-gray-200 bg-white px-3 py-2">
                <div className="text-xs text-gray-500">{label}</div>
                <div className="text-sm font-bold text-gray-900">{value}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-lg border border-gray-300 overflow-hidden text-sm font-semibold">
              {(['calendar', 'list'] as const).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} className={`px-3 py-1.5 capitalize ${view === v ? 'bg-indigo-600 text-white' : 'bg-white text-gray-900 hover:bg-gray-50'}`} onClick={() => setView(v)}>
                  {v}
                </button>
              ))}
            </div>
            <button type="button" className={button} onClick={() => downloadCsv(`attendance-${person.code}-${start}-to-${end}.csv`, dayRows(calendar, [person]))}>Export</button>
          </div>

          {view === 'calendar' ? (
            <MonthCalendar mode={calendar} start={start} end={end} days={person.days} />
          ) : (
            <DataTable
              key={start}
              rows={person.days}
              rowKey={(d) => `${d.date}|${d.shift}|${d.first_in}`}
              empty="Nothing recorded."
              columns={[
                { header: 'Date', sortValue: (d) => d.date, className: 'whitespace-nowrap', cell: (d) => showDate(calendar, d.date) },
                { header: 'Shift', cell: (d) => d.shift ?? '—' },
                { header: 'Status', cell: (d) => (d.status ? <span className={`whitespace-nowrap rounded border-l-4 px-2 py-0.5 text-xs font-semibold ${STATUS_TONE[d.status]?.tone}`}>{STATUS[d.status]}</span> : '—') },
                { header: 'Check-in', cell: (d) => d.first_in?.slice(0, 5) ?? '—' },
                { header: 'Check-out', cell: (d) => d.last_out?.slice(0, 5) ?? '—' },
                { header: 'Worked', cell: (d) => hours(d.worked_minutes) },
                { header: 'Overtime', cell: (d) => (d.overtime ? hours(d.overtime) : '—') },
                {
                  header: 'Notes',
                  cell: (d) => (
                    <div className="flex flex-wrap gap-1">
                      {d.holiday && <span className="text-xs text-gray-700">{d.holiday}</span>}
                      {marks(d).map((m) => (
                        <span key={m.text} className={`rounded px-1.5 text-xs font-semibold ${m.tone}`}>{m.text}</span>
                      ))}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </>
      )}
    </div>
  );
}
