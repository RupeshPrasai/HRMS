'use client';

import { FormEvent, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { addDays, dayLabel, Rotation, ShiftOption, todayText, WEEKDAYS } from '@/lib/shifts';
import ActionButtons from '@/components/ActionButtons';
import DataTable from '@/components/DataTable';

type TargetType = 'COMPANY' | 'LOCATION' | 'DEPARTMENT' | 'EMPLOYEE';

const TARGET_LABEL: Record<TargetType, string> = { COMPANY: 'Everyone', LOCATION: 'Location', DEPARTMENT: 'Department', EMPLOYEE: 'Employee' };
const VIEW_DAYS = 14;

interface Named {
  id: string;
  name: string;
}
interface Targets {
  employees: Named[];
  departments: Named[];
  locations: Named[];
}
interface Assignment {
  id: string;
  target_type: TargetType;
  target_name: string;
  template_name: string | null;
  rotation_name: string | null;
  weekdays: number[];
  anchor_day: number;
  start_date: string;
  end_date: string | null;
}
interface Day {
  date: string;
  holiday: string | null;
  off: boolean;
  source: TargetType | null;
  shift: { name: string; start_time: string; end_time: string; second_start_time: string | null; second_end_time: string | null } | null;
}
interface Schedule {
  dates: string[];
  employees: { id: string; name: string; days: Day[] }[];
}

const blankForm = () => ({
  target_type: 'COMPANY' as TargetType,
  target_id: '',
  kind: 'shift' as 'shift' | 'rotation',
  template_id: '',
  rotation_id: '',
  weekdays: [0, 1, 2, 3, 4, 5],
  anchor_day: '1',
  start_date: todayText(),
  end_date: '',
});

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const label = 'block text-sm font-medium text-gray-700 mb-1';

export default function ShiftAssignmentsPage() {
  const scope = useAttendanceScope();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [targets, setTargets] = useState<Targets>({ employees: [], departments: [], locations: [] });
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [rotations, setRotations] = useState<Rotation[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [from, setFrom] = useState(todayText());
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(blankForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [removing, setRemoving] = useState('');

  const load = () => {
    const company = scope.companyId;
    if (!company) {
      setAssignments([]);
      return;
    }
    setError('');
    Promise.all([
      apiClient.getShiftAssignments(company),
      apiClient.getShiftTargets(company),
      apiClient.getShiftTemplates(company),
      apiClient.getRotations(company),
    ])
      .then(([rows, people, templates, patterns]) => {
        setAssignments(rows.data);
        setTargets(people.data);
        setShifts(templates.data);
        setRotations(patterns.data);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load assignments')));
  };

  const loadSchedule = () => {
    if (!scope.companyId) return setSchedule(null);
    apiClient
      .getSchedule(scope.companyId, from, VIEW_DAYS)
      .then((res) => setSchedule(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load the schedule')));
  };

  useEffect(() => {
    setAdding(false);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId]);

  useEffect(() => {
    loadSchedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId, from]);

  const set = (patch: Partial<ReturnType<typeof blankForm>>) => {
    setFormError('');
    setForm((f) => ({ ...f, ...patch }));
  };

  const options =
    form.target_type === 'EMPLOYEE' ? targets.employees : form.target_type === 'DEPARTMENT' ? targets.departments : targets.locations;
  const rotation = rotations.find((r) => r.id === form.rotation_id);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!scope.companyId) return;
    if (form.target_type !== 'COMPANY' && !form.target_id) return setFormError('Choose who the shift is for.');
    if (form.kind === 'shift' && !form.template_id) return setFormError('Choose a shift.');
    if (form.kind === 'rotation' && !form.rotation_id) return setFormError('Choose a rotation.');
    if (form.kind === 'shift' && !form.weekdays.length) return setFormError('Choose the working days.');
    if (!form.start_date) return setFormError('Choose the start date.');
    const shift = form.kind === 'shift';
    setSaving(true);
    try {
      await apiClient.createShiftAssignment({
        company_id: scope.companyId,
        target_type: form.target_type,
        target_id: form.target_type === 'COMPANY' ? null : form.target_id,
        template_id: shift ? form.template_id : null,
        rotation_id: shift ? null : form.rotation_id,
        weekdays: shift ? form.weekdays : [],
        anchor_day: shift ? 1 : Number(form.anchor_day),
        start_date: form.start_date,
        end_date: form.end_date || null,
      });
      setAdding(false);
      load();
      loadSchedule();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save the assignment'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await apiClient.removeShiftAssignment(id);
      setRemoving('');
      load();
      loadSchedule();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not remove the assignment'));
    }
  };

  const cell = (day: Day) => {
    const s = day.shift;
    return (
      <div title={day.source ? `From the ${TARGET_LABEL[day.source].toLowerCase()} rule` : undefined}>
        {day.holiday && <div className="text-xs font-semibold text-purple-700">{day.holiday}</div>}
        {s ? (
          <div className="rounded bg-blue-50 px-2 py-1">
            <div className="font-medium text-gray-900">{s.name}</div>
            <div className="text-xs text-gray-600">
              {s.start_time}–{s.end_time}
              {s.second_start_time && `, ${s.second_start_time}–${s.second_end_time}`}
            </div>
          </div>
        ) : (
          <span className="text-gray-400">{day.off ? 'Off' : '—'}</span>
        )}
      </div>
    );
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Assign shifts</h2>
          <p className="text-gray-600 mt-1">
            Who works which shift or rotation, from when. For one person the most specific rule wins: employee, then department, location, everyone.
          </p>
        </div>
        <button
          onClick={() => {
            setForm(blankForm());
            setFormError('');
            setAdding(true);
          }}
          disabled={!scope.companyId}
          className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
        >
          + Assign shift
        </button>
      </div>

      {((!scope.companyId && scope.hint) || scope.error || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{scope.error || error || scope.hint}</div>
      )}

      {adding && (
        <form onSubmit={save} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-gray-900">New assignment</h3>
            <button type="button" onClick={() => setAdding(false)} aria-label="Close" title="Close" className="w-8 h-8 shrink-0 rounded-md text-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800">
              ✕
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={label}>For</label>
              <select className={input} value={form.target_type} onChange={(e) => set({ target_type: e.target.value as TargetType, target_id: '' })}>
                {(Object.keys(TARGET_LABEL) as TargetType[]).map((t) => (
                  <option key={t} value={t}>{TARGET_LABEL[t]}</option>
                ))}
              </select>
            </div>
            {form.target_type !== 'COMPANY' ? (
              <div>
                <label className={label}>Which {TARGET_LABEL[form.target_type].toLowerCase()}</label>
                <select className={input} value={form.target_id} onChange={(e) => set({ target_id: e.target.value })}>
                  <option value="">Choose…</option>
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div />
            )}
            <div>
              <label className={label}>Works</label>
              <select className={input} value={form.kind} onChange={(e) => set({ kind: e.target.value as 'shift' | 'rotation' })}>
                <option value="shift">The same shift on set weekdays</option>
                <option value="rotation">A rotation</option>
              </select>
            </div>
            {form.kind === 'shift' ? (
              <div>
                <label className={label}>Shift</label>
                <select className={input} value={form.template_id} onChange={(e) => set({ template_id: e.target.value })}>
                  <option value="">Choose…</option>
                  {shifts
                    .filter((s) => s.is_active)
                    .map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.start_time}–{s.end_time})</option>
                    ))}
                </select>
              </div>
            ) : (
              <div>
                <label className={label}>Rotation</label>
                <select className={input} value={form.rotation_id} onChange={(e) => set({ rotation_id: e.target.value, anchor_day: '1' })}>
                  <option value="">Choose…</option>
                  {rotations
                    .filter((r) => r.is_active)
                    .map((r) => (
                      <option key={r.id} value={r.id}>{r.name} ({r.days.length} days)</option>
                    ))}
                </select>
              </div>
            )}
          </div>

          {form.kind === 'shift' ? (
            <div>
              <span className={label}>Working days</span>
              <div className="flex flex-wrap gap-4 text-sm text-gray-700">
                {WEEKDAYS.map((name, i) => (
                  <label key={name} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={form.weekdays.includes(i)}
                      onChange={(e) => set({ weekdays: e.target.checked ? [...form.weekdays, i] : form.weekdays.filter((d) => d !== i) })}
                    />
                    {name}
                  </label>
                ))}
              </div>
            </div>
          ) : (
            rotation && (
              <div className="max-w-sm">
                <label className={label}>Day of the cycle on the start date</label>
                <select className={input} value={form.anchor_day} onChange={(e) => set({ anchor_day: e.target.value })}>
                  {rotation.days.map((id, i) => (
                    <option key={i} value={i + 1}>Day {i + 1}: {id ? (shifts.find((s) => s.id === id)?.name ?? 'Removed') : 'Off'}</option>
                  ))}
                </select>
              </div>
            )
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={label}>From</label>
              <input type="date" className={input} value={form.start_date} onChange={(e) => set({ start_date: e.target.value })} />
            </div>
            <div>
              <label className={label}>Until (optional)</label>
              <input type="date" className={input} value={form.end_date} onChange={(e) => set({ end_date: e.target.value })} />
            </div>
          </div>
          <p className="text-xs text-gray-500">
            An earlier assignment to the same people ends the day before this one starts. Shifts already set for today and past days are not changed.
          </p>

          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <button type="button" onClick={() => setAdding(false)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save assignment'}
            </button>
          </div>
        </form>
      )}

      <DataTable
        rows={assignments}
        rowKey={(a) => a.id}
        empty={scope.companyId ? 'No shifts assigned yet.' : 'Choose a company to see its assignments.'}
        columns={[
          {
            header: 'For',
            sortValue: (a) => a.target_name,
            className: 'font-semibold text-gray-900',
            cell: (a) => (
              <>
                {a.target_name} {a.target_type !== 'COMPANY' && <span className="font-normal text-gray-500">({TARGET_LABEL[a.target_type].toLowerCase()})</span>}
              </>
            ),
          },
          { header: 'Works', cell: (a) => (a.rotation_name ? `${a.rotation_name} rotation` : `${a.template_name}, ${[...a.weekdays].sort().map((d) => WEEKDAYS[d]).join(' ')}`) },
          { header: 'From', sortValue: (a) => a.start_date, cell: (a) => a.start_date },
          { header: 'Until', sortValue: (a) => a.end_date ?? '', cell: (a) => a.end_date ?? '—' },
          {
            header: 'Actions',
            className: 'whitespace-nowrap',
            cell: (a) =>
              removing === a.id ? (
                <>
                  <button onClick={() => remove(a.id)} className="text-red-600 font-semibold mr-3">Confirm remove</button>
                  <button onClick={() => setRemoving('')} className="text-gray-600">Keep</button>
                </>
              ) : (
                <ActionButtons onDelete={() => setRemoving(a.id)} deleteTitle={`Remove the assignment for ${a.target_name}`} deleteLabel="Remove" />
              ),
          },
        ]}
      />

      {schedule && schedule.employees.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-gray-900">Coming shifts</h3>
            <div className="flex gap-2 text-sm">
              <button onClick={() => setFrom(addDays(from, -7))} className="px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-50">← Week</button>
              <button onClick={() => setFrom(todayText())} className="px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-50">Today</button>
              <button onClick={() => setFrom(addDays(from, 7))} className="px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-50">Week →</button>
            </div>
          </div>
          <DataTable
            rows={schedule.employees}
            rowKey={(e) => e.id}
            empty="No employees."
            columns={[
              {
                header: 'Employee',
                sortValue: (e) => e.name,
                headerClassName: 'sticky left-0 bg-gray-50',
                className: 'sticky left-0 bg-white font-semibold text-gray-900 whitespace-nowrap',
                cell: (e) => e.name,
              },
              ...schedule.dates.map((d, i) => ({
                header: dayLabel(d),
                headerClassName: 'whitespace-nowrap',
                className: 'align-top whitespace-nowrap',
                cell: (e: Schedule['employees'][number]) => cell(e.days[i]),
              })),
            ]}
          />
        </div>
      )}
    </div>
  );
}
