'use client';

import { FormEvent, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { todayText } from '@/lib/shifts';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';

interface Policy {
  id: string;
  effective_from: string;
  daily_basis: string;
  daily_after_minutes: number;
  weekly_after_minutes: number | null;
  week_starts_on: number;
  min_overtime_minutes: number;
  rounding_minutes: number;
  holiday_work: string;
  day_off_work: string;
  stale_minutes: number;
  offline_minutes: number;
  drift_minutes: number;
  max_shift_minutes: number | null;
  min_rest_minutes: number | null;
  max_week_minutes: number | null;
  max_consecutive_days: number | null;
  limit_action: string;
  created_by: string;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const hoursOf = (minutes: number) => String(Math.round((minutes / 60) * 100) / 100);
const minutesOf = (hours: string) => Math.round(Number(hours) * 60);

/** The limits that can be switched on, each with the value it starts at. */
const LIMITS = [
  ['max_shift_hours', 'Limit how long one shift can be', 'No shift longer than', 'hours', '16', 1, 24],
  ['min_rest_hours', 'Require rest between working days', 'At least', 'hours between one day’s shift and the next', '11', 1, 24],
  ['max_week_hours', 'Limit planned hours in a week', 'No more than', 'hours a week, not counting unpaid breaks', '48', 1, 168],
  ['max_consecutive_days', 'Limit working days in a row', 'No more than', 'days in a row', '6', 1, 31],
] as const;

/** What is typed. null = switched off. */
interface Form {
  effective_from: string;
  daily_basis: string;
  daily_hours: string;
  weekly_hours: string | null;
  week_starts_on: string;
  min_overtime_minutes: string;
  rounding_minutes: string;
  holiday_work: string;
  day_off_work: string;
  stale_minutes: string;
  offline_hours: string;
  drift_minutes: string;
  max_shift_hours: string | null;
  min_rest_hours: string | null;
  max_week_hours: string | null;
  max_consecutive_days: string | null;
  limit_action: string;
}

const blank = (): Form => ({
  effective_from: todayText(),
  daily_basis: 'DAILY_HOURS',
  daily_hours: '8',
  weekly_hours: '48',
  week_starts_on: '0',
  min_overtime_minutes: '0',
  rounding_minutes: '1',
  holiday_work: 'OVERTIME',
  day_off_work: 'OVERTIME',
  stale_minutes: '15',
  offline_hours: '24',
  drift_minutes: '5',
  max_shift_hours: null,
  min_rest_hours: null,
  max_week_hours: null,
  max_consecutive_days: null,
  limit_action: 'WARN',
});

const optionalHours = (minutes: number | null) => (minutes === null ? null : hoursOf(minutes));
const optionalMinutes = (hours: string | null) => (hours === null ? null : minutesOf(hours));

const formFrom = (p: Policy): Form => ({
  effective_from: todayText(),
  daily_basis: p.daily_basis,
  daily_hours: hoursOf(p.daily_after_minutes),
  weekly_hours: optionalHours(p.weekly_after_minutes),
  week_starts_on: String(p.week_starts_on),
  min_overtime_minutes: String(p.min_overtime_minutes),
  rounding_minutes: String(p.rounding_minutes),
  holiday_work: p.holiday_work,
  day_off_work: p.day_off_work,
  stale_minutes: String(p.stale_minutes),
  offline_hours: hoursOf(p.offline_minutes),
  drift_minutes: String(p.drift_minutes),
  max_shift_hours: optionalHours(p.max_shift_minutes),
  min_rest_hours: optionalHours(p.min_rest_minutes),
  max_week_hours: optionalHours(p.max_week_minutes),
  max_consecutive_days: p.max_consecutive_days === null ? null : String(p.max_consecutive_days),
  limit_action: p.limit_action,
});

const overtimeText = (daily: string, dailyHours: string, weekly: string | null) => {
  const parts = [
    daily === 'DAILY_HOURS' && `over ${dailyHours} hours in a day`,
    daily === 'BEYOND_SHIFT' && 'beyond the rostered shift',
    weekly !== null && `over ${weekly} hours in a week`,
  ].filter(Boolean);
  return parts.length ? `Time worked ${parts.join(', or ')}.` : 'No daily or weekly overtime.';
};

/** What is wrong with the numbers typed, if anything. */
function problemIn(f: Form) {
  const checks: [string | null, string, number, number][] = [
    [f.daily_basis === 'DAILY_HOURS' ? f.daily_hours : null, 'Daily overtime hours', 1, 24],
    [f.weekly_hours, 'Weekly overtime hours', 1, 168],
    [f.min_overtime_minutes, 'Smallest overtime', 0, 240],
    [f.rounding_minutes, 'Rounding', 1, 60],
    [f.stale_minutes, 'Minutes before “not responding”', 2, 1440],
    [f.offline_hours, 'Hours before “offline”', 0.25, 336],
    [f.drift_minutes, 'Clock tolerance', 1, 120],
    ...LIMITS.map(([key, title, , , , min, max]): [string | null, string, number, number] => [f[key], title, min, max]),
  ];
  const wrong = checks.find(([value, , min, max]) => value !== null && (value.trim() === '' || !(Number(value) >= min && Number(value) <= max)));
  return wrong ? `${wrong[1]}: enter a number from ${wrong[2]} to ${wrong[3]}.` : '';
}

const small = 'w-20 px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const pick = 'px-2 py-1 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const card = 'bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-4';

export default function RulesTab({ tab }: { tab: 'attendance' | 'shift' }) {
  const scope = useAttendanceScope();
  const [versions, setVersions] = useState<Policy[]>([]);
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const dialog = useConfirmDialog();

  const today = todayText();
  /** Newest first, so the first one that has started is in force. */
  const current = versions.find((v) => v.effective_from.slice(0, 10) <= today);

  const load = (companyId: string) => {
    setLoading(true);
    return apiClient
      .getAttendancePolicies(companyId)
      .then((res) => {
        const list: Policy[] = res.data;
        setVersions(list);
        setForm(list[0] ? formFrom(list[0]) : blank());
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load the rules')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setVersions([]);
    setForm(blank());
    setError('');
    setSaved('');
    if (scope.companyId) load(scope.companyId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setSaved('');
    setForm((f) => ({ ...f, [key]: value }));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!scope.companyId) return;
    const problem = problemIn(form);
    if (problem) return setError(problem);
    setSaving(true);
    setError('');
    try {
      await apiClient.saveAttendancePolicy({
        company_id: scope.companyId,
        effective_from: form.effective_from,
        daily_basis: form.daily_basis,
        daily_after_minutes: minutesOf(form.daily_hours),
        weekly_after_minutes: optionalMinutes(form.weekly_hours),
        week_starts_on: Number(form.week_starts_on),
        min_overtime_minutes: Number(form.min_overtime_minutes),
        rounding_minutes: Number(form.rounding_minutes),
        holiday_work: form.holiday_work,
        day_off_work: form.day_off_work,
        stale_minutes: Number(form.stale_minutes),
        offline_minutes: minutesOf(form.offline_hours),
        drift_minutes: Number(form.drift_minutes),
        max_shift_minutes: optionalMinutes(form.max_shift_hours),
        min_rest_minutes: optionalMinutes(form.min_rest_hours),
        max_week_minutes: optionalMinutes(form.max_week_hours),
        max_consecutive_days: form.max_consecutive_days === null ? null : Number(form.max_consecutive_days),
        limit_action: form.limit_action,
      });
      await load(scope.companyId);
      setSaved('Rules saved.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the rules'));
    } finally {
      setSaving(false);
    }
  };

  const remove = (p: Policy) =>
    dialog.confirm(
      {
        title: 'Remove this version?',
        message: `The rules starting ${p.effective_from.slice(0, 10)} have not applied yet and will be removed.`,
        confirmText: 'Remove',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.removeAttendancePolicy(p.id, scope.companyId!);
          await load(scope.companyId!);
        } catch (err) {
          setError(getErrorMessage(err, 'Could not remove the version'));
        }
      },
    );

  /** A small box that sits inside a sentence. */
  const amount = (key: Exclude<keyof Form, 'effective_from'>, name: string) => (
    <input type="number" step="any" aria-label={name} className={small} value={form[key] ?? ''} onChange={(e) => set(key, e.target.value)} />
  );
  /** An on/off switch with its settings shown underneath while on. */
  const option = (on: boolean, toggle: (on: boolean) => void, title: string, detail?: React.ReactNode) => (
    <div className="py-3">
      <label className="flex items-center gap-3 text-sm font-semibold text-gray-900">
        <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={on} onChange={(e) => toggle(e.target.checked)} />
        {title}
      </label>
      {on && detail && <div className="ml-7 mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-700">{detail}</div>}
    </div>
  );
  const limited = LIMITS.some(([key]) => form[key] !== null);

  return (
    <div className="space-y-6 max-w-3xl">
      {((!scope.companyId && scope.hint) || scope.error || error) && (
        <div role="alert" className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{scope.error || error || scope.hint}</div>
      )}
      {scope.companyId && !loading && !versions.length && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          Nothing is saved yet, so no overtime is counted. Common values are filled in: check them and press Save.
        </div>
      )}

      <form onSubmit={save} noValidate className="space-y-6">
        {tab === 'attendance' ? (
          <>
            <div className={card}>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Overtime</h3>
                <p className="text-sm text-indigo-700">{overtimeText(form.daily_basis, form.daily_hours, form.weekly_hours)}</p>
              </div>
              <div className="divide-y divide-gray-100">
                {option(
                  form.daily_basis !== 'NONE',
                  (on) => set('daily_basis', on ? 'DAILY_HOURS' : 'NONE'),
                  'Daily overtime',
                  <>
                    After
                    <select aria-label="Daily overtime starts after" className={pick} value={form.daily_basis} onChange={(e) => set('daily_basis', e.target.value)}>
                      <option value="DAILY_HOURS">a set number of hours</option>
                      <option value="BEYOND_SHIFT">the rostered shift’s hours</option>
                    </select>
                    {form.daily_basis === 'DAILY_HOURS' && <>{amount('daily_hours', 'Daily hours')} hours in a day</>}
                  </>,
                )}
                {option(
                  form.weekly_hours !== null,
                  (on) => set('weekly_hours', on ? '48' : null),
                  'Weekly overtime',
                  <>
                    After {amount('weekly_hours', 'Weekly hours')} hours in a week starting
                    <select aria-label="Week starts on" className={pick} value={form.week_starts_on} onChange={(e) => set('week_starts_on', e.target.value)}>
                      {DAYS.map((d, i) => (
                        <option key={d} value={i}>{d}</option>
                      ))}
                    </select>
                  </>,
                )}
                {option(form.holiday_work === 'OVERTIME', (on) => set('holiday_work', on ? 'OVERTIME' : 'NORMAL'), 'All work on a holiday is overtime')}
                {option(form.day_off_work === 'OVERTIME', (on) => set('day_off_work', on ? 'OVERTIME' : 'NORMAL'), 'All work on a day off is overtime')}
              </div>
              <details className="text-sm text-gray-700">
                <summary className="cursor-pointer font-semibold text-indigo-600">Rounding</summary>
                <div className="mt-3 space-y-2">
                  <p>Ignore daily overtime under {amount('min_overtime_minutes', 'Smallest overtime in minutes')} minutes.</p>
                  <p>Round overtime down to steps of {amount('rounding_minutes', 'Rounding in minutes')} minutes (1 = no rounding).</p>
                </div>
              </details>
            </div>

            <details className={`${card} text-sm text-gray-700`}>
              <summary className="cursor-pointer text-base font-bold text-gray-900">
                Device warnings <span className="text-sm font-normal text-gray-500">(the usual values suit most companies)</span>
              </summary>
              <p>Warn that a device is not responding after {amount('stale_minutes', 'Minutes before not responding')} minutes of silence. Shifts affected show “Awaiting data” instead of absent.</p>
              <p>Call it offline after {amount('offline_hours', 'Hours before offline')} hours.</p>
              <p>Flag punches when a device clock is more than {amount('drift_minutes', 'Clock tolerance in minutes')} minutes out.</p>
            </details>
          </>
        ) : (
          <div className={card}>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Shift limits</h3>
              <p className="text-sm text-gray-600">Checked when shifts are rostered. Switch on only the ones you want.</p>
            </div>
            <div className="divide-y divide-gray-100">
              {LIMITS.map(([key, title, before, after, usual]) => (
                <div key={key}>
                  {option(form[key] !== null, (on) => set(key, on ? usual : null), title, <>{before} {amount(key, title)} {after}</>)}
                </div>
              ))}
            </div>
            {limited && (
              <fieldset className="space-y-2 text-sm text-gray-700">
                <legend className="font-semibold text-gray-900 mb-1">If someone assigns or changes a shift that breaks a limit</legend>
                {[
                  ['WARN', 'Allow it, and show a warning on the roster'],
                  ['BLOCK', 'Do not allow it'],
                ].map(([value, text]) => (
                  <label key={value} className="flex items-center gap-3">
                    <input type="radio" name="limit_action" className="accent-indigo-600" checked={form.limit_action === value} onChange={() => set('limit_action', value)} />
                    {text}
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-700">
          <label className="flex items-center gap-2">
            Apply from
            <input type="date" required className={pick} value={form.effective_from} onChange={(e) => set('effective_from', e.target.value)} />
          </label>
          <button type="submit" disabled={!scope.companyId || saving || loading} className="px-5 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save'}
          </button>
          {saved && <span className="text-green-700">{saved}</span>}
          <p className="w-full text-xs text-gray-500">
            {form.effective_from < today ? 'A past date changes what is already shown from that day on.' : 'Days before this date keep the rules they had.'}
          </p>
        </div>
      </form>

      {versions.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-indigo-600">Saved changes ({versions.length})</summary>
          <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white text-sm">
            {versions.map((v) => {
              const from = v.effective_from.slice(0, 10);
              return (
                <li key={v.id} className="flex flex-wrap items-center gap-3 px-4 py-2">
                  <span className="font-semibold text-gray-900">From {from}</span>
                  {v.id === current?.id && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">In force</span>}
                  <span className="text-gray-500">saved by {v.created_by}</span>
                  {from > today && <button type="button" className="ml-auto font-semibold text-red-600 hover:underline" onClick={() => remove(v)}>Remove</button>}
                </li>
              );
            })}
          </ul>
        </details>
      )}

      <ConfirmDialog isOpen={dialog.isOpen} options={dialog.options} onConfirm={dialog.handleConfirm} onCancel={dialog.handleCancel} />
    </div>
  );
}
