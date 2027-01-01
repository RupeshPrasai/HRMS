'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import ActionButtons from '@/components/ActionButtons';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import DataTable from '@/components/DataTable';
import { BreakPolicy, BreakRule, hoursText, toNumber } from '@/lib/shifts';
import { STANDARD_BREAK_POLICIES } from '@/lib/standardBreaks';

/** What is typed: hours for placement, minutes for lengths. */
interface RuleForm {
  id?: string;
  name: string;
  paid: boolean;
  mandatory: boolean;
  from: string;
  to: string;
  min: string;
  max: string;
  requiredAfter: string;
  autoDeduct: boolean;
}

const blankRule = (): RuleForm => ({
  name: '', paid: false, mandatory: false, from: '4', to: '5', min: '30', max: '60', requiredAfter: '', autoDeduct: true,
});

const hoursOf = (minutes: number) => String(Math.round((minutes / 60) * 100) / 100);
const minutesOf = (hours: string) => Math.round(Number(hours) * 60);

const toForm = (r: BreakRule): RuleForm => ({
  id: r.id,
  name: r.name,
  paid: r.paid,
  mandatory: r.mandatory,
  from: hoursOf(r.after_from_minutes),
  to: hoursOf(r.after_to_minutes),
  min: String(r.min_minutes),
  max: String(r.max_minutes),
  requiredAfter: r.required_after_minutes == null ? '' : hoursOf(r.required_after_minutes),
  autoDeduct: r.auto_deduct,
});

const toRule = (r: RuleForm): BreakRule => ({
  id: r.id,
  name: r.name.trim(),
  paid: r.paid,
  mandatory: r.mandatory,
  after_from_minutes: minutesOf(r.from),
  after_to_minutes: minutesOf(r.to || r.from),
  min_minutes: toNumber(r.min) ?? 0,
  max_minutes: toNumber(r.max) ?? 0,
  required_after_minutes: r.requiredAfter.trim() ? minutesOf(r.requiredAfter) : null,
  auto_deduct: r.autoDeduct,
});

const placed = (r: BreakRule) =>
  r.after_from_minutes === r.after_to_minutes
    ? `${hoursOf(r.after_from_minutes)} h after start`
    : `${hoursOf(r.after_from_minutes)} to ${hoursOf(r.after_to_minutes)} h after start`;

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const label = 'block text-sm font-medium text-gray-700 mb-1';

export default function BreakPoliciesPage() {
  const scope = useAttendanceScope();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const [policies, setPolicies] = useState<BreakPolicy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<{ editing: BreakPolicy | null } | null>(null);
  const [name, setName] = useState('');
  const [active, setActive] = useState(true);
  const [rules, setRules] = useState<RuleForm[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  /** Names ticked in the standard list, or null while it is closed. */
  /** The policy that could not be deleted, to point at the shifts holding it. */
  const [blocked, setBlocked] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[] | null>(null);
  const added = new Set(policies.map((p) => p.name.toLowerCase()));

  const load = () => {
    if (!scope.companyId) return setPolicies([]);
    setLoading(true);
    setError('');
    setBlocked(null);
    apiClient
      .getBreakPolicies(scope.companyId)
      .then((res) => setPolicies(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load break policies')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setPanel(null);
    setPicked(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId]);

  const open = (policy: BreakPolicy | null) => {
    setName(policy?.name ?? '');
    setActive(policy?.is_active ?? true);
    setRules(policy ? policy.rules.map(toForm) : [blankRule()]);
    setFormError('');
    setPicked(null);
    setPanel({ editing: policy });
  };

  const openStandard = () => {
    setPanel(null);
    setFormError('');
    setPicked([]);
  };

  const addStandard = async () => {
    const company = scope.companyId;
    if (!company || !picked) return;
    if (!picked.length) return setFormError('Tick at least one policy.');
    setSaving(true);
    setFormError('');
    try {
      for (const standard of STANDARD_BREAK_POLICIES.filter((p) => picked.includes(p.name))) {
        await apiClient.createBreakPolicy({ company_id: company, name: standard.name, rules: standard.rules });
      }
      setPicked(null);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not add the policies'));
    } finally {
      setSaving(false);
      load();
    }
  };

  const remove = (policy: BreakPolicy) =>
    confirm(
      {
        title: `Delete ${policy.name}?`,
        message: 'It will no longer be listed or available to shifts.',
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        setError('');
        setBlocked(null);
        try {
          await apiClient.removeBreakPolicy(policy.id);
          setPanel(null);
          load();
        } catch (err) {
          setError(getErrorMessage(err, 'Could not delete the policy'));
          if (policy._count.templates) setBlocked(policy.id);
        }
      },
    );

  const change = (index: number, patch: Partial<RuleForm>) =>
    setRules((list) => list.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!scope.companyId) return;
    if (!name.trim()) return setFormError('Enter a policy name.');
    if (rules.some((r) => !r.name.trim() || !r.from.trim() || !r.min.trim() || !r.max.trim())) {
      return setFormError('Each break needs a name, a start time and its shortest and longest length.');
    }
    const payload = { company_id: scope.companyId, name: name.trim(), is_active: active, rules: rules.map(toRule) };
    setSaving(true);
    setFormError('');
    try {
      if (panel?.editing) await apiClient.updateBreakPolicy(panel.editing.id, payload);
      else await apiClient.createBreakPolicy(payload);
      setPanel(null);
      load();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save the policy'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Break policies</h2>
          <p className="text-gray-600 mt-1">
            The breaks a shift can have. Each is placed from the start of the shift, so one policy works for any start time.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={openStandard}
            disabled={!scope.companyId || loading}
            className="px-4 py-2 rounded-md border border-indigo-600 text-indigo-600 font-semibold hover:bg-indigo-50 disabled:opacity-50 whitespace-nowrap"
          >
            Add standard breaks
          </button>
          <button
            onClick={() => open(null)}
            disabled={!scope.companyId}
            className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
          >
            + New policy
          </button>
        </div>
      </div>

      {((!scope.companyId && scope.hint) || scope.error || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {scope.error || error || scope.hint}
          {blocked && (
            <Link href={`/hr/time-attendance/templates?policy=${blocked}`} className="ml-2 font-semibold underline">
              View shifts
            </Link>
          )}
        </div>
      )}

      {picked && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-gray-900">Standard break policies</h3>
            <button type="button" onClick={() => setPicked(null)} aria-label="Close" title="Close" className="w-8 h-8 shrink-0 rounded-md text-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800">
              ✕
            </button>
          </div>
          <p className="text-sm text-gray-600">
            The Labour Act 2017 (section 28) gives a paid half hour after 5 hours of continuous work. Anything beyond that is common
            practice, so check it against your own rules. You can edit each policy after adding it.
          </p>
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-md">
            {STANDARD_BREAK_POLICIES.map((p) => {
              const exists = added.has(p.name.toLowerCase());
              return (
                <label key={p.name} className={`flex gap-3 p-4 ${exists ? 'opacity-60' : 'cursor-pointer hover:bg-gray-50'}`}>
                  <input
                    type="checkbox"
                    className="mt-1"
                    disabled={exists}
                    checked={exists || picked.includes(p.name)}
                    onChange={(e) => setPicked(e.target.checked ? [...picked, p.name] : picked.filter((n) => n !== p.name))}
                  />
                  <span>
                    <span className="block font-semibold text-gray-900">{p.name}{exists ? ' (already added)' : ''}</span>
                    <span className="block text-sm text-gray-600">{p.about}</span>
                    <span className="block text-sm text-gray-500 mt-1">
                      {p.rules
                        .map((r) => `${r.name}: ${r.min_minutes === r.max_minutes ? r.min_minutes : `${r.min_minutes}–${r.max_minutes}`} min, ${placed(r)}${r.mandatory ? '' : ', optional'}`)
                        .join(' · ')}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <button type="button" onClick={() => setPicked(null)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="button" onClick={addStandard} disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Adding…' : 'Add selected'}
            </button>
          </div>
        </div>
      )}

      {panel && (
        <form onSubmit={save} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-lg font-bold text-gray-900">{panel.editing ? `Edit ${panel.editing.name}` : 'New break policy'}</h3>
            <button type="button" onClick={() => setPanel(null)} aria-label="Close" title="Close" className="w-8 h-8 shrink-0 rounded-md text-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800">
              ✕
            </button>
          </div>
          <div className="max-w-sm">
            <label className={label}>Policy name</label>
            <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Standard day breaks" />
          </div>

          {rules.map((r, i) => (
            <div key={r.id ?? `new-${i}`} className="border border-gray-200 rounded-md p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={label}>Break name</label>
                  <input className={input} value={r.name} onChange={(e) => change(i, { name: e.target.value })} placeholder="Lunch" />
                </div>
                <div>
                  <label className={label}>Paid or unpaid</label>
                  <select className={input} value={r.paid ? 'paid' : 'unpaid'} onChange={(e) => change(i, { paid: e.target.value === 'paid' })}>
                    <option value="unpaid">Unpaid</option>
                    <option value="paid">Paid (counts as work)</option>
                  </select>
                </div>
                <div>
                  <label className={label}>Required after (hours of work)</label>
                  <input className={input} inputMode="decimal" value={r.requiredAfter} onChange={(e) => change(i, { requiredAfter: e.target.value })} placeholder="Not required" />
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className={label}>Earliest (hours after start)</label>
                  <input className={input} inputMode="decimal" value={r.from} onChange={(e) => change(i, { from: e.target.value })} />
                </div>
                <div>
                  <label className={label}>Latest (hours after start)</label>
                  <input className={input} inputMode="decimal" value={r.to} onChange={(e) => change(i, { to: e.target.value })} />
                </div>
                <div>
                  <label className={label}>Shortest (min)</label>
                  <input className={input} inputMode="numeric" value={r.min} onChange={(e) => change(i, { min: e.target.value })} />
                </div>
                <div>
                  <label className={label}>Longest (min)</label>
                  <input className={input} inputMode="numeric" value={r.max} onChange={(e) => change(i, { max: e.target.value })} />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-700">
                <div className="flex flex-wrap gap-5">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={r.mandatory} onChange={(e) => change(i, { mandatory: e.target.checked })} />
                    Mandatory
                  </label>
                  {!r.paid && (
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={r.autoDeduct} onChange={(e) => change(i, { autoDeduct: e.target.checked })} />
                      Deduct even if not punched
                    </label>
                  )}
                </div>
                <button type="button" onClick={() => setRules((list) => list.filter((_, n) => n !== i))} className="text-red-600 hover:text-red-800 font-medium">
                  Remove
                </button>
              </div>
            </div>
          ))}

          <button type="button" onClick={() => setRules((list) => [...list, blankRule()])} className="px-4 py-2 rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50">
            + Add break to policy
          </button>

          {panel.editing && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              Active (can be chosen on new shifts)
            </label>
          )}

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
            <button type="button" onClick={() => setPanel(null)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Save policy'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading policies…</p>
      ) : policies.length === 0 ? (
        scope.companyId && <p className="text-sm text-gray-500">No break policies yet. Add one before adding breaks to shifts.</p>
      ) : (
        policies.map((p) => (
          <div key={p.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="flex justify-between items-center px-4 py-3 border-b border-gray-200">
              <div>
                <h3 className="font-bold text-gray-900">{p.name}</h3>
                <p className="text-xs text-gray-500">
                  Version {p.version} · used by {p._count.templates} shift{p._count.templates === 1 ? '' : 's'}
                  {p._count.templates > 0 && (
                    <>
                      {' · '}
                      <Link href={`/hr/time-attendance/templates?policy=${p.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
                        View shifts
                      </Link>
                    </>
                  )}
                  {p.is_active ? '' : ' · inactive'}
                </p>
              </div>
              <ActionButtons
                onEdit={() => open(p)}
                editTitle={`Edit ${p.name}`}
                editLabel="Edit"
                onDelete={() => remove(p)}
                deleteTitle={`Delete ${p.name}`}
                deleteLabel="Delete"
              />
            </div>
            <DataTable
              bare
              rows={p.rules}
              rowKey={(r) => r.id!}
              empty="No breaks in this policy."
              columns={[
                { header: 'Break', sortValue: (r) => r.name, className: 'font-semibold text-gray-900', cell: (r) => r.name },
                { header: 'Paid or unpaid', sortValue: (r) => (r.paid ? 'Paid' : 'Unpaid'), cell: (r) => (r.paid ? 'Paid' : 'Unpaid') },
                { header: 'Placed', cell: (r) => placed(r) },
                { header: 'Length', cell: (r) => `${r.min_minutes}–${r.max_minutes} min` },
                {
                  header: 'Mandatory',
                  sortValue: (r) => (r.mandatory ? 'Yes' : 'No'),
                  cell: (r) => (
                    <>
                      {r.mandatory ? 'Yes' : 'No'}
                      {r.required_after_minutes != null && `, required after ${hoursText(r.required_after_minutes)}`}
                    </>
                  ),
                },
              ]}
            />
          </div>
        ))
      )}
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
