'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { addDays, Rotation, ShiftOption, todayText, WEEKDAYS } from '@/lib/shifts';
import DatePicker, { showDate, useCalendarMode } from '@/components/DatePicker';
import { PageLoader } from '@/components/PageLoader';
import SearchableSelect from '@/components/SearchableSelect';
import { Assignment, LIST, statusOf, TARGET_LABEL, TargetType } from './shared';

interface Named {
  id: string;
  name: string;
}
interface Targets {
  employees: Named[];
  departments: Named[];
  locations: Named[];
}

const blankForm = () => ({
  target_type: 'COMPANY' as TargetType,
  target_id: '',
  extra: false,
  kind: 'shift' as 'shift' | 'rotation',
  template_id: '',
  rotation_id: '',
  weekdays: [0, 1, 2, 3, 4, 5],
  anchor_day: '1',
  works_on_holidays: false,
  start_date: todayText(),
  end_date: '',
});

const DAY_PRESETS: [string, number[]][] = [
  ['Sun–Fri', [0, 1, 2, 3, 4, 5]],
  ['Mon–Fri', [1, 2, 3, 4, 5]],
  ['Every day', [0, 1, 2, 3, 4, 5, 6]],
];

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const label = 'block text-sm font-medium text-gray-700 mb-1';
const choice = (on: boolean) =>
  `px-4 py-2 rounded-lg border text-sm font-semibold ${on ? 'border-indigo-600 bg-indigo-100 text-indigo-800' : 'border-gray-300 bg-white text-gray-900 hover:bg-gray-50'}`;

const Step = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="space-y-3 pb-5 border-b border-gray-200 last:border-0">
    <legend className="mb-3 font-semibold text-gray-900">{title}</legend>
    {children}
  </fieldset>
);

/** The page for a new assignment, or for editing the one with the given id. */
export default function AssignmentForm({ assignmentId }: { assignmentId?: string }) {
  const router = useRouter();
  const scope = useAttendanceScope();
  const [calendar] = useCalendarMode();
  const [targets, setTargets] = useState<Targets>({ employees: [], departments: [], locations: [] });
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [rotations, setRotations] = useState<Rotation[]>([]);
  const [existing, setExisting] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const editing = existing.find((a) => a.id === assignmentId);
  // Once it has begun, the start date is part of what already happened.
  const started = !!editing && editing.start_date <= todayText();
  const ended = !!editing && statusOf(editing) === 'ended';

  useEffect(() => {
    const company = scope.companyId;
    // Everything chosen belongs to one company.
    setForm(blankForm());
    setError('');
    if (!company) return setLoading(false);
    let current = true;
    setLoading(true);
    Promise.all([
      apiClient.getShiftTargets(company),
      apiClient.getShiftTemplates(company),
      apiClient.getRotations(company),
      apiClient.getShiftAssignments(company),
    ])
      .then(([people, templates, patterns, rows]) => {
        if (!current) return;
        setTargets(people.data);
        setShifts(templates.data);
        setRotations(patterns.data);
        setExisting(rows.data);
        const found = (rows.data as Assignment[]).find((a) => a.id === assignmentId);
        if (found) {
          setForm({
            target_type: found.target_type,
            target_id: found.target_id ?? '',
            extra: found.slot > 1,
            kind: found.rotation_id ? 'rotation' : 'shift',
            template_id: found.template_id ?? '',
            rotation_id: found.rotation_id ?? '',
            weekdays: found.rotation_id ? blankForm().weekdays : found.weekdays,
            anchor_day: String(found.anchor_day),
            works_on_holidays: found.works_on_holidays,
            start_date: found.start_date,
            end_date: found.end_date ?? '',
          });
        }
      })
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load the form')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [scope.companyId, assignmentId]);

  const set = (patch: Partial<ReturnType<typeof blankForm>>) => {
    setFormError('');
    setForm((f) => ({ ...f, ...patch }));
  };

  const everyone = form.target_type === 'COMPANY';
  const choices = form.target_type === 'EMPLOYEE' ? targets.employees : form.target_type === 'DEPARTMENT' ? targets.departments : targets.locations;
  const target = choices.find((c) => c.id === form.target_id);
  const activeShifts = shifts.filter((s) => s.is_active);
  const activeRotations = rotations.filter((r) => r.is_active);
  const shift = activeShifts.find((s) => s.id === form.template_id);
  const rotation = activeRotations.find((r) => r.id === form.rotation_id);
  const date = (iso: string) => showDate(calendar, iso);

  // What saving does to an assignment these people already have; the server applies the same rule.
  const overlapping = existing.filter(
    (a) =>
      a.id !== assignmentId &&
      a.target_type === form.target_type &&
      // A new extra shift replaces nothing.
      (editing ? a.slot === editing.slot : !form.extra && a.slot === 1) &&
      (everyone || a.target_id === form.target_id) &&
      (!form.end_date || a.start_date <= form.end_date) &&
      (!a.end_date || a.end_date >= form.start_date),
  );
  // When editing, the one closed to make room for this one moves with it; any other overlap is refused.
  const dayBefore = editing && addDays(editing.start_date, -1);
  const blocking = editing
    ? overlapping.find((a) => a.end_date !== dayBefore)
    : overlapping.find((a) => a.start_date >= form.start_date);
  const ending = editing || blocking ? undefined : overlapping[0];

  const who = everyone ? 'Everyone' : target?.name;
  const what =
    form.kind === 'shift'
      ? shift && form.weekdays.length && `${shift.name} (${shift.start_time}–${shift.end_time}) on ${[...form.weekdays].sort().map((d) => WEEKDAYS[d]).join(', ')}`
      : rotation && `the ${rotation.name} rotation`;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!scope.companyId) return;
    if (!everyone && !form.target_id) return setFormError('Choose who the shift is for.');
    if (form.kind === 'shift' && !form.template_id) return setFormError('Choose a shift.');
    if (form.kind === 'rotation' && !form.rotation_id) return setFormError('Choose a rotation.');
    if (form.kind === 'shift' && !form.weekdays.length) return setFormError('Choose the working days.');
    if (!form.start_date) return setFormError('Choose the start date.');
    const fixed = form.kind === 'shift';
    setSaving(true);
    try {
      const payload = {
        company_id: scope.companyId,
        target_type: form.target_type,
        target_id: everyone ? null : form.target_id,
        extra: form.extra,
        template_id: fixed ? form.template_id : null,
        rotation_id: fixed ? null : form.rotation_id,
        weekdays: fixed ? form.weekdays : [],
        anchor_day: fixed ? 1 : Number(form.anchor_day),
        works_on_holidays: form.works_on_holidays,
        start_date: form.start_date,
        end_date: form.end_date || null,
      };
      if (assignmentId) await apiClient.updateShiftAssignment(assignmentId, payload);
      else await apiClient.createShiftAssignment(payload);
      router.push(LIST);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save the assignment'));
      setSaving(false);
    }
  };

  const unavailable = !assignmentId || loading ? '' : !editing ? 'This assignment is not in the selected company.' : ended ? 'This assignment has ended and cannot be changed.' : '';
  const message = scope.error || error || (!scope.companyId ? scope.hint : unavailable);

  return (
    <div className="p-8 space-y-4">
      <div>
        <Link href={LIST} className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          ← Assign shifts
        </Link>
        <h2 className="mt-2 text-2xl font-black text-gray-900 tracking-tight">{assignmentId ? 'Edit assignment' : 'New assignment'}</h2>
        {assignmentId && <p className="text-sm text-gray-600">Changes apply from tomorrow. Today and earlier days stay as they were.</p>}
      </div>

      {message && <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{message}</div>}

      {scope.companyId && loading && <PageLoader />}

      {scope.companyId && !loading && !error && !unavailable && (
        <form onSubmit={save} className="bg-white rounded-lg shadow-sm border border-gray-200 px-6 pt-6 space-y-5">
          <Step title="1. Who is it for?">
            {editing ? (
              <p className="text-sm text-gray-900">
                <strong>{editing.target_name}</strong>
                {editing.target_type !== 'COMPANY' && ` (${TARGET_LABEL[editing.target_type].toLowerCase()})`}
                <span className="block text-xs text-gray-500">To change who it is for, remove this assignment and add a new one.</span>
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(TARGET_LABEL) as TargetType[]).map((t) => (
                    <button key={t} type="button" aria-pressed={form.target_type === t} className={choice(form.target_type === t)} onClick={() => set({ target_type: t, target_id: '' })}>
                      {TARGET_LABEL[t]}
                    </button>
                  ))}
                </div>
                {!everyone && (
                  <div className="max-w-sm">
                    <span className={label}>Which {TARGET_LABEL[form.target_type].toLowerCase()}</span>
                    <SearchableSelect
                      ariaLabel={`Which ${TARGET_LABEL[form.target_type].toLowerCase()}`}
                      className={input}
                      value={form.target_id}
                      onChange={(id) => set({ target_id: id })}
                      options={choices.map((c) => ({ value: c.id, label: c.name }))}
                    />
                  </div>
                )}
              </>
            )}
          </Step>

          <Step title="2. What do they work?">
            {editing ? (
              editing.slot > 1 && <p className="text-sm font-semibold text-indigo-700">Extra shift</p>
            ) : (
              <div>
                <div className="flex flex-wrap gap-2">
                  {[false, true].map((extra) => (
                    <button key={String(extra)} type="button" aria-pressed={form.extra === extra} className={choice(form.extra === extra)} onClick={() => set({ extra })}>
                      {extra ? 'Add an extra shift' : 'Main shift'}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {form.extra ? 'Worked as well as their other shifts, at least an hour apart.' : 'Replaces their current main shift from the start date.'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={form.kind === 'shift'} className={choice(form.kind === 'shift')} onClick={() => set({ kind: 'shift' })}>
                Same shift on set weekdays
              </button>
              <button type="button" aria-pressed={form.kind === 'rotation'} className={choice(form.kind === 'rotation')} onClick={() => set({ kind: 'rotation' })}>
                Rotation
              </button>
            </div>

            {form.kind === 'shift' ? (
              <>
                <div className="max-w-sm">
                  <span className={label}>Shift</span>
                  <SearchableSelect
                    ariaLabel="Shift"
                    className={input}
                    value={form.template_id}
                    onChange={(id) => set({ template_id: id })}
                    options={activeShifts.map((s) => ({ value: s.id, label: `${s.name} (${s.start_time}–${s.end_time})` }))}
                  />
                  {!activeShifts.length && (
                    <p className="mt-1 text-sm text-amber-700">
                      No active shifts. <Link href="/hr/time-attendance/templates/new" className="font-semibold underline">Create a shift template</Link>
                    </p>
                  )}
                </div>
                <div>
                  <span className={label}>Working days</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {WEEKDAYS.map((name, i) => {
                      const on = form.weekdays.includes(i);
                      return (
                        <button key={name} type="button" aria-pressed={on} className={choice(on)} onClick={() => set({ weekdays: on ? form.weekdays.filter((d) => d !== i) : [...form.weekdays, i] })}>
                          {name}
                        </button>
                      );
                    })}
                    {DAY_PRESETS.map(([title, days]) => (
                      <button key={title} type="button" className="text-sm font-medium text-indigo-600 hover:underline ml-2" onClick={() => set({ weekdays: days })}>
                        {title}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="max-w-sm">
                  <span className={label}>Rotation</span>
                  <SearchableSelect
                    ariaLabel="Rotation"
                    className={input}
                    value={form.rotation_id}
                    onChange={(id) => set({ rotation_id: id, anchor_day: '1' })}
                    options={activeRotations.map((r) => ({ value: r.id, label: `${r.name} (${r.days.length} days)` }))}
                  />
                  {!activeRotations.length && (
                    <p className="mt-1 text-sm text-amber-700">
                      No active rotations. <Link href="/hr/time-attendance/rotations" className="font-semibold underline">Create a rotation</Link>
                    </p>
                  )}
                </div>
                {rotation && (
                  <div className="max-w-sm">
                    <label className={label}>Day of the cycle on the start date</label>
                    <select className={input} value={form.anchor_day} onChange={(e) => set({ anchor_day: e.target.value })}>
                      {rotation.days.map((id, i) => (
                        <option key={i} value={i + 1}>Day {i + 1}: {id ? (shifts.find((s) => s.id === id)?.name ?? 'Removed') : 'Off'}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            <label className="flex items-start gap-2 text-sm text-gray-900">
              <input type="checkbox" className="mt-0.5 w-4 h-4 accent-indigo-600" checked={form.works_on_holidays} onChange={(e) => set({ works_on_holidays: e.target.checked })} />
              <span>
                <span className="font-semibold">Works on holidays</span>
                <span className="block text-xs text-gray-500">
                  Leave unticked to give a day off on holidays. For a few people who must work them, add a separate assignment for those people with this ticked.
                </span>
              </span>
            </label>
          </Step>

          <Step title="3. When?">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <span className={label}>From</span>
                <DatePicker value={form.start_date} disabled={started} min={editing ? addDays(todayText(), 1) : undefined} onChange={(iso) => set({ start_date: iso || todayText() })} className={`${input} bg-white`} />
              </div>
              <div>
                <span className={label}>Until (optional)</span>
                <DatePicker value={form.end_date} min={started ? todayText() : form.start_date} onChange={(iso) => set({ end_date: iso })} placeholder="Ongoing" className={`${input} bg-white`} />
              </div>
            </div>
          </Step>

          {who && what && (
            <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 space-y-1">
              <p>
                <strong>{who}</strong> will {(editing ? editing.slot > 1 : form.extra) ? 'also ' : ''}work {what}, from <strong>{date(form.start_date)}</strong>
                {form.end_date ? <> to <strong>{date(form.end_date)}</strong></> : ' onwards'}.
                {form.works_on_holidays ? ' Holidays are working days.' : ' Holidays are days off.'}
              </p>
              {ending && <p className="text-amber-700">Their current assignment, from {date(ending.start_date)}, will end the day before.</p>}
              {blocking && (
                <p className="text-red-600">
                  {editing ? `These dates overlap their assignment from ${date(blocking.start_date)}.` : `They already have an assignment from ${date(blocking.start_date)}. Remove it first.`}
                </p>
              )}
            </div>
          )}

          <div className="sticky bottom-0 z-20 -mx-6 px-6 py-4 bg-white/95 backdrop-blur border-t border-gray-200 rounded-b-lg flex flex-wrap items-center justify-end gap-3">
            {formError && <p role="alert" className="mr-auto text-sm text-red-600">{formError}</p>}
            <Link href={LIST} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
              Cancel
            </Link>
            <button type="submit" disabled={saving || !!blocking} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Saving…' : assignmentId ? 'Save changes' : 'Save assignment'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
