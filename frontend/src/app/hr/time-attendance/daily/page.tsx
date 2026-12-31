'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { appliesToText, Holiday } from '@/lib/holidays';
import { can, useAuthStore } from '@/stores/authStore';

interface Punch {
  id: string;
  time: string;
  direction: string;
  device: string | null;
  source: string;
}

interface Row {
  key: string;
  device_pin: string;
  employee: { id: string; code: string; name: string; department: string | null } | null;
  first_in: string | null;
  last_out: string | null;
  minutes: number | null;
  punches: Punch[];
  holiday: string | null;
}

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date());
const clock = (t: string | null) => (t ? t.slice(0, 5) : '—');
const hours = (m: number | null) => (m === null ? '—' : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} m`);
const DIRECTION: Record<string, string> = { IN: 'Check-in', OUT: 'Check-out', UNKNOWN: 'Not pressed' };

export default function DailyAttendancePage() {
  const { companyId } = useAttendanceScope();
  const [date, setDate] = useState(today);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(
    (quiet = false) => {
      if (!companyId || !date) return setRows([]);
      if (!quiet) setLoading(true);
      apiClient
        .getAttendanceDay(companyId, date)
        .then((res) => {
          setRows(res.data);
          setError('');
        })
        .catch((err) => setError(getErrorMessage(err, 'Failed to load attendance')))
        .finally(() => setLoading(false));
    },
    [companyId, date],
  );

  // New punches appear without reloading the page.
  useEffect(() => {
    load();
    const timer = setInterval(() => load(true), 15_000);
    return () => clearInterval(timer);
  }, [load]);

  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const canSeeHolidays = can(useAuthStore((state) => state.user), 'HOLIDAYS:READ');
  useEffect(() => {
    setHolidays([]);
    if (!companyId || !date || !canSeeHolidays) return;
    let current = true;
    apiClient
      .getHolidays(companyId, Number(date.slice(0, 4)))
      .then((res) => current && setHolidays((res.data as Holiday[]).filter((h) => h.start_date <= date && date <= h.end_date)))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [companyId, date, canSeeHolidays]);

  const person = rows.find((r) => r.key === selected);
  const unmatched = rows.filter((r) => !r.employee).length;

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Daily attendance</h1>
          <p className="text-gray-600 mt-1">Who punched on the day, from devices and connectors. Refreshes every 15 seconds.</p>
        </div>
        <label className="text-sm font-medium text-gray-700">
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="ml-3 px-3 py-2 border border-gray-300 rounded-md text-sm" />
        </label>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 text-sm">{error}</div>}
      {holidays.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 text-orange-900 rounded-md px-4 py-3 text-sm">
          Holiday: {holidays.map((h) => `${h.name} (${appliesToText(h.targets)})`).join(' · ')}
        </div>
      )}
      {unmatched > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {unmatched} device PIN{unmatched > 1 ? 's are' : ' is'} not matched to an employee.{' '}
          <Link href="/settings/time-attendance/employees" className="font-semibold underline">Assign PINs</Link>
        </div>
      )}

      <div className="flex gap-6 items-start">
        <div className="flex-1 min-w-0 bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
          {!companyId ? (
            <p className="p-6 text-sm text-gray-500">Choose a company in the top bar.</p>
          ) : loading ? (
            <p className="p-6 text-sm text-gray-500">Loading…</p>
          ) : rows.length === 0 ? (
            <p className="p-6 text-sm text-gray-500">No punches on this date.</p>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  {['Employee', 'Department', 'First in', 'Last out', 'First to last', 'Punches'].map((h) => (
                    <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.key} onClick={() => setSelected(r.key)} className={`cursor-pointer hover:bg-gray-50 ${selected === r.key ? 'bg-indigo-50' : ''}`}>
                    <td className="px-4 py-3">
                      {r.employee ? (
                        <>
                          <div className="font-semibold text-gray-900">{r.employee.name}</div>
                          <div className="text-xs text-gray-500">{r.employee.code} · PIN {r.device_pin}</div>
                          {r.holiday && <span className="mt-1 inline-block rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">Holiday: {r.holiday}</span>}
                        </>
                      ) : (
                        <div className="font-semibold text-amber-700">PIN {r.device_pin} · not matched</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{r.employee?.department ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{clock(r.first_in)}</td>
                    <td className="px-4 py-3 text-gray-700">{clock(r.last_out)}</td>
                    <td className="px-4 py-3 text-gray-700">{hours(r.minutes)}</td>
                    <td className="px-4 py-3 text-gray-700">{r.punches.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {person && (
          <aside className="w-80 shrink-0 bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <div className="flex justify-between items-start mb-3">
              <h2 className="font-bold text-gray-900">{person.employee?.name ?? `PIN ${person.device_pin}`}</h2>
              <button onClick={() => setSelected(null)} aria-label="Close" className="text-gray-500 hover:text-gray-900">✕</button>
            </div>
            <ul className="divide-y divide-gray-100">
              {person.punches.map((p) => (
                <li key={p.id} className="py-2 flex justify-between gap-3 text-sm">
                  <span className="font-mono text-gray-900">{p.time}</span>
                  <span className="text-right">
                    <span className="block text-gray-800">{DIRECTION[p.direction] ?? p.direction}</span>
                    <span className="block text-xs text-gray-500">{p.device ?? (p.source === 'MANUAL' ? 'Manual entry' : 'Removed device')}</span>
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}
