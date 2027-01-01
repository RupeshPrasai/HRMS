'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { BreakPolicy, hoursText, ShiftSummary, toNumber } from '@/lib/shifts';
import { PageLoader } from '@/components/PageLoader';
import ActionButtons from '@/components/ActionButtons';
import DataTable from '@/components/DataTable';
import SearchableSelect from '@/components/SearchableSelect';
import { SHIFT_COLOURS } from '@/lib/shiftColours';
import { Template } from './shared';

const LIST = '/hr/time-attendance/templates';

const THRESHOLDS = [
  ['early_start_minutes', 'Start early allowed (min)'],
  ['late_after_minutes', 'Late after start (min)'],
  ['left_early_minutes', 'Left early (min before end)'],
  ['stayed_late_minutes', 'Stayed late (min after end)'],
] as const;

interface Form {
  name: string;
  type: Template['type'];
  start_time: string;
  end_time: string;
  second_start_time: string;
  second_end_time: string;
  minHours: string;
  break_policy_id: string;
  breaks: { rule_id: string; after: string; length: string }[];
  early_start_minutes: string;
  late_after_minutes: string;
  left_early_minutes: string;
  stayed_late_minutes: string;
  is_active: boolean;
  color: string;
}

const blankForm = (): Form => ({
  name: '', type: 'FIXED', start_time: '09:00', end_time: '17:00', second_start_time: '13:00', second_end_time: '17:00',
  minHours: '8', break_policy_id: '', breaks: [], early_start_minutes: '', late_after_minutes: '',
  left_early_minutes: '', stayed_late_minutes: '', is_active: true, color: '',
});

const hoursOf = (minutes: number) => String(Math.round((minutes / 60) * 100) / 100);
const text = (value: number | null) => (value == null ? '' : String(value));

const toForm = (t: Template): Form => ({
  name: t.name,
  type: t.type,
  start_time: t.start_time,
  end_time: t.end_time,
  second_start_time: t.second_start_time ?? '13:00',
  second_end_time: t.second_end_time ?? '17:00',
  minHours: t.min_work_minutes ? hoursOf(t.min_work_minutes) : '8',
  break_policy_id: t.break_policy_id ?? '',
  breaks: t.breaks.map((b) => ({ rule_id: b.rule_id, after: hoursOf(b.after_minutes), length: String(b.length_minutes) })),
  early_start_minutes: text(t.early_start_minutes),
  late_after_minutes: text(t.late_after_minutes),
  left_early_minutes: text(t.left_early_minutes),
  stayed_late_minutes: text(t.stayed_late_minutes),
  is_active: t.is_active,
  color: t.color ?? '',
});

const toPayload = (f: Form, companyId: string) => ({
  company_id: companyId,
  name: f.name.trim() || 'New shift',
  type: f.type,
  start_time: f.start_time,
  end_time: f.end_time,
  second_start_time: f.type === 'SPLIT' ? f.second_start_time : null,
  second_end_time: f.type === 'SPLIT' ? f.second_end_time : null,
  min_work_minutes: f.type === 'FLEXIBLE' ? Math.round(Number(f.minHours) * 60) : null,
  break_policy_id: f.break_policy_id || null,
  breaks: f.breaks.map((b) => ({
    rule_id: b.rule_id,
    after_minutes: Math.round(Number(b.after) * 60),
    length_minutes: Number(b.length),
  })),
  early_start_minutes: toNumber(f.early_start_minutes),
  late_after_minutes: toNumber(f.late_after_minutes),
  left_early_minutes: toNumber(f.left_early_minutes),
  stayed_late_minutes: toNumber(f.stayed_late_minutes),
  is_active: f.is_active,
  color: f.color || null,
});

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const label = 'block text-sm font-medium text-gray-700 mb-1';

/** The page for a new shift template, or for editing the one with the given id. */
export default function TemplateForm({ templateId }: { templateId?: string }) {
  const router = useRouter();
  const scope = useAttendanceScope();
  const [editing, setEditing] = useState<Template | null>(null);
  const [policies, setPolicies] = useState<BreakPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState<Form>(blankForm());
  const [summary, setSummary] = useState<ShiftSummary | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const ready = !loading && !error && (!templateId || !!editing);

  useEffect(() => {
    const company = scope.companyId;
    // Break policies belong to a company, so a choice made for another company is dropped.
    setForm((f) => ({ ...f, break_policy_id: '', breaks: [] }));
    setEditing(null);
    setSummary(null);
    setError('');
    if (!company) return setLoading(false);
    let current = true;
    setLoading(true);
    Promise.all([apiClient.getBreakPolicies(company), templateId ? apiClient.getShiftTemplates(company) : null])
      .then(([breaks, shifts]) => {
        if (!current) return;
        setPolicies(breaks.data);
        const found = (shifts?.data as Template[] | undefined)?.find((t) => t.id === templateId);
        if (found) {
          setEditing(found);
          setForm(toForm(found));
        }
      })
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load the shift')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [scope.companyId, templateId]);

  // The server does the arithmetic, so the preview always matches what saving will accept.
  useEffect(() => {
    if (!ready || !scope.companyId) return;
    setFormError(''); // the last save's message is out of date once something changes
    let current = true;
    const timer = setTimeout(() => {
      apiClient
        .checkShiftTemplate(toPayload(form, scope.companyId!))
        .then((res) => current && setSummary(res.data))
        .catch(() => current && setSummary(null));
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [form, ready, scope.companyId]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const changeBreak = (ruleId: string, patch: Partial<Form['breaks'][number]>) =>
    set('breaks', form.breaks.map((b) => (b.rule_id === ruleId ? { ...b, ...patch } : b)));

  const rules = policies.find((p) => p.id === form.break_policy_id)?.rules ?? [];

  const addBreak = (ruleId: string) => {
    const rule = rules.find((r) => r.id === ruleId);
    if (!rule) return;
    set('breaks', [...form.breaks, { rule_id: ruleId, after: hoursOf(rule.after_from_minutes), length: String(rule.max_minutes) }]);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!scope.companyId) return;
    if (!form.name.trim()) return setFormError('Enter a shift name.');
    if (!form.start_time || !form.end_time) return setFormError('Enter the start and end times.');
    setSaving(true);
    setFormError('');
    try {
      const payload = toPayload(form, scope.companyId);
      if (templateId) await apiClient.updateShiftTemplate(templateId, payload);
      else await apiClient.createShiftTemplate(payload);
      router.push(LIST);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save the shift'));
      setSaving(false);
    }
  };

  const timeField = (key: 'start_time' | 'end_time' | 'second_start_time' | 'second_end_time', title: string) => (
    <div>
      <label className={label}>{title}</label>
      <input type="time" className={input} value={form[key]} onChange={(e) => set(key, e.target.value)} />
    </div>
  );

  const message =
    scope.error || error || (!scope.companyId ? scope.hint : templateId && !loading && !editing ? 'This shift is not in the selected company.' : '');

  return (
    <div className="p-8 space-y-4">
      <div>
        <Link href={LIST} className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
          ← Shift templates
        </Link>
        <h2 className="mt-2 text-2xl font-black text-gray-900 tracking-tight">
          {templateId ? `Edit ${editing?.name ?? 'shift'}` : 'New shift template'}
        </h2>
      </div>

      {message && <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{message}</div>}

      {scope.companyId && loading && <PageLoader />}

      {scope.companyId && ready && (
      <form onSubmit={save} className="bg-white rounded-lg shadow-sm border border-gray-200 px-6 pt-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={label}>Name</label>
            <input className={input} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Morning" />
          </div>
          <div>
            <label className={label}>Type</label>
            <select className={input} value={form.type} onChange={(e) => set('type', e.target.value as Form['type'])}>
              <option value="FIXED">Fixed (day or night)</option>
              <option value="SPLIT">Split (two windows)</option>
              <option value="FLEXIBLE">Flexible (core hours and a minimum)</option>
            </select>
          </div>
          {timeField('start_time', form.type === 'FLEXIBLE' ? 'Core starts' : 'Starts')}
          {timeField('end_time', form.type === 'FLEXIBLE' ? 'Core ends' : 'Ends')}
          {form.type === 'SPLIT' && timeField('second_start_time', 'Second window starts')}
          {form.type === 'SPLIT' && timeField('second_end_time', 'Second window ends')}
          {form.type === 'FLEXIBLE' && (
            <div>
              <label className={label}>Minimum hours</label>
              <input className={input} inputMode="decimal" value={form.minHours} onChange={(e) => set('minHours', e.target.value)} />
            </div>
          )}
        </div>

        <div>
          <span className={label}>Colour in the roster</span>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={!form.color} onClick={() => set('color', '')} className={`h-8 px-3 rounded-lg border text-sm font-semibold ${!form.color ? 'border-indigo-600 bg-indigo-100 text-indigo-800' : 'border-gray-300 text-gray-900 hover:bg-gray-50'}`}>
              Automatic
            </button>
            {SHIFT_COLOURS.map(([hex, name]) => (
              <button
                key={hex}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={form.color.toLowerCase() === hex}
                onClick={() => set('color', hex)}
                style={{ backgroundColor: hex }}
                className={`w-8 h-8 rounded-lg ${form.color.toLowerCase() === hex ? 'ring-2 ring-offset-2 ring-indigo-600' : ''}`}
              />
            ))}
            <label className="flex items-center gap-2 text-sm text-gray-700">
              Other
              <input type="color" value={form.color || SHIFT_COLOURS[0][0]} onChange={(e) => set('color', e.target.value)} className="w-10 h-8 cursor-pointer rounded border border-gray-300 bg-white" />
            </label>
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-gray-200">
          <h4 className="font-semibold text-gray-900">Breaks</h4>
          <div className="max-w-sm">
            <label className={label}>Break policy</label>
            <SearchableSelect
              ariaLabel="Break policy"
              className={input}
              value={form.break_policy_id}
              onChange={(id) => setForm((f) => ({ ...f, break_policy_id: id, breaks: [] }))}
              options={[
                { value: '', label: 'No breaks' },
                ...policies.filter((p) => p.is_active || p.id === form.break_policy_id).map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
          </div>
          {form.breaks.length > 0 && (
            <div className="rounded-lg border border-gray-200">
              <DataTable
                bare
                rows={form.breaks}
                rowKey={(b) => b.rule_id}
                empty="No breaks added."
                columns={[
                  {
                    header: 'Break',
                    className: 'font-semibold text-gray-900',
                    cell: (b) => {
                      const rule = rules.find((r) => r.id === b.rule_id);
                      return (
                        <>
                          {rule?.name} <span className="font-normal text-gray-500">({rule?.paid ? 'paid' : 'unpaid'})</span>
                        </>
                      );
                    },
                  },
                  {
                    header: 'Hours after start',
                    cell: (b) => (
                      <input
                        aria-label="Hours after start"
                        className={`${input} max-w-[9rem]`}
                        inputMode="decimal"
                        value={b.after}
                        onChange={(e) => changeBreak(b.rule_id, { after: e.target.value })}
                      />
                    ),
                  },
                  {
                    header: 'Minutes',
                    cell: (b) => (
                      <input
                        aria-label="Minutes"
                        className={`${input} max-w-[7rem]`}
                        inputMode="numeric"
                        value={b.length}
                        onChange={(e) => changeBreak(b.rule_id, { length: e.target.value })}
                      />
                    ),
                  },
                  {
                    header: 'Actions',
                    cell: (b) => (
                      <ActionButtons
                        onDelete={() => set('breaks', form.breaks.filter((x) => x.rule_id !== b.rule_id))}
                        deleteTitle="Remove break"
                        deleteLabel="Remove"
                      />
                    ),
                  },
                ]}
              />
            </div>
          )}
          {form.break_policy_id && (
            <div className="max-w-sm">
              <SearchableSelect
                ariaLabel="Add break from policy"
                placeholder="+ Add break from policy"
                className={input}
                value=""
                onChange={addBreak}
                options={rules.filter((r) => !form.breaks.some((b) => b.rule_id === r.id)).map((r) => ({ value: r.id!, label: r.name }))}
              />
            </div>
          )}
        </div>

        <div className="space-y-3 pt-4 border-t border-gray-200">
          <h4 className="font-semibold text-gray-900">Clock-in thresholds</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {THRESHOLDS.map(([key, title]) => (
              <div key={key}>
                <label className={label}>{title}</label>
                <input className={input} inputMode="numeric" value={form[key]} onChange={(e) => set(key, e.target.value)} placeholder="Default" />
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500">Blank uses the company default.</p>
        </div>

        {editing && (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            Active (can be scheduled)
          </label>
        )}

        {summary && (
          <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 text-sm space-y-1">
            <p className="text-gray-800">
              Planned {hoursText(summary.span_minutes)}
              {summary.unpaid_break_minutes > 0 && `, ${summary.unpaid_break_minutes} min unpaid break`}
              {summary.paid_break_minutes > 0 && `, ${summary.paid_break_minutes} min paid break`}
              {' · '}<strong>{hoursText(summary.counted_minutes)} counted</strong>
              {summary.overnight && ' · ends next day'}
            </p>
            {summary.errors.map((m) => <p key={m} className="text-red-600">{m}</p>)}
            {summary.warnings.map((m) => <p key={m} className="text-amber-700">{m}</p>)}
          </div>
        )}

        {/* Stays at the bottom of the window while the form scrolls, as on the employee form. */}
        <div className="sticky bottom-0 z-20 -mx-6 px-6 py-4 bg-white/95 backdrop-blur border-t border-gray-200 rounded-b-lg flex flex-wrap items-center justify-end gap-3">
          {formError && <p role="alert" className="mr-auto text-sm text-red-600">{formError}</p>}
          <Link href={LIST} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save template'}
          </button>
        </div>
      </form>
      )}
    </div>
  );
}
