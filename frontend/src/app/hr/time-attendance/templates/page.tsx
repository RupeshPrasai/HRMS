'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { BreakPolicy, hoursText } from '@/lib/shifts';
import ActionButtons from '@/components/ActionButtons';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import DataTable from '@/components/DataTable';
import Switch from '@/components/Switch';
import { shiftColour } from '@/lib/shiftColours';
import { Template, TYPE_LABEL } from './shared';

const LIST = '/hr/time-attendance/templates';

const planned = (t: Template) => {
  if (t.type === 'SPLIT') return `${t.start_time}–${t.end_time} and ${t.second_start_time}–${t.second_end_time}`;
  if (t.type === 'FLEXIBLE') return `Core ${t.start_time}–${t.end_time}, at least ${hoursText(t.min_work_minutes ?? 0)}`;
  return t.summary.overnight ? `${t.start_time} → ${t.end_time} next day` : `${t.start_time}–${t.end_time}`;
};

export default function ShiftTemplatesPage() {
  // Reading the address needs a Suspense boundary for the production build.
  return (
    <Suspense>
      <ShiftTemplates />
    </Suspense>
  );
}

/** A fixed shift that runs past midnight is listed as a night shift. */
const typeOf = (t: Template) => (t.summary.overnight && t.type === 'FIXED' ? 'Night' : TYPE_LABEL[t.type]);
const breaksOf = (t: Template) =>
  t.breaks.length ? t.breaks.map((b) => `${b.name} ${b.length_minutes} min ${b.paid ? 'paid' : 'unpaid'}`).join(', ') : '—';

const STATUS_TABS = [
  ['all', 'All'],
  ['active', 'Active'],
  ['inactive', 'Inactive'],
] as const;
type Status = (typeof STATUS_TABS)[number][0];
const inStatus = (t: Template, status: Status) => status === 'all' || t.is_active === (status === 'active');

const VIEWS = [
  ['table', 'Table'],
  ['cards', 'Cards'],
] as const;

const field = 'px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm';

function ShiftTemplates() {
  const router = useRouter();
  /** Set by "View shifts" on a break policy: list only the shifts that use it. */
  const policyFilter = useSearchParams().get('policy');
  const scope = useAttendanceScope();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [policies, setPolicies] = useState<BreakPolicy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [layout, setLayout] = useState<(typeof VIEWS)[number][0]>('table');
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();

  useEffect(() => {
    setTemplates([]);
    setPolicies([]);
    setPicked(new Set());
    setError('');
    const company = scope.companyId;
    if (!company) return;
    let current = true;
    setLoading(true);
    Promise.all([apiClient.getShiftTemplates(company), apiClient.getBreakPolicies(company)])
      .then(([shifts, breaks]) => {
        if (!current) return;
        setTemplates(shifts.data);
        setPolicies(breaks.data);
      })
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load shifts')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [scope.companyId]);

  /** Loads the list again after a change, without blanking the table or the message above it. */
  const reload = () =>
    apiClient
      .getShiftTemplates(scope.companyId!)
      .then((res) => setTemplates(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load shifts')));

  const term = search.trim().toLowerCase();
  const shown = templates.filter(
    (t) =>
      inStatus(t, status) &&
      (!type || typeOf(t) === type) &&
      (!policyFilter || t.break_policy_id === policyFilter) &&
      (!term || `${t.name} ${breaksOf(t)}`.toLowerCase().includes(term)),
  );
  const types = Array.from(new Set(templates.map(typeOf))).sort();
  const empty = !scope.companyId
    ? 'Choose a company to see its shifts.'
    : templates.length
      ? 'No shifts match the search or filters.'
      : 'No shift templates yet. Add one to start.';

  // Bulk actions apply only to shifts on screen, never to rows hidden by a filter.
  const chosen = shown.filter((t) => picked.has(t.id));
  const switchedOn = chosen.filter((t) => t.is_active);
  const switchedOff = chosen.filter((t) => !t.is_active);

  /** Runs one change after another, then says which shifts refused it and why. */
  const apply = async (rows: Template[], change: (t: Template) => Promise<unknown>) => {
    setBusy(true);
    setError('');
    const failed: { id: string; message: string }[] = [];
    for (const t of rows) {
      try {
        await change(t);
      } catch (err) {
        failed.push({ id: t.id, message: `${t.name}: ${getErrorMessage(err, 'Could not change the shift')}` });
      }
    }
    await reload();
    // Only the ones that failed stay ticked.
    setPicked(new Set(failed.map((f) => f.id)));
    setError(failed.map((f) => f.message).join(' '));
    setBusy(false);
  };

  /** Asks first, both for a row's switch and for the bulk buttons. */
  const setActive = (rows: Template[], active: boolean, change: () => unknown) => {
    const verb = active ? 'Activate' : 'Deactivate';
    const one = rows.length === 1;
    confirm(
      {
        title: one ? `${verb} ${rows[0].name}?` : `${verb} ${rows.length} shifts?`,
        message: active
          ? `${one ? 'It' : 'They'} will be available to assign and add to rotations.`
          : `${one ? 'It' : 'They'} will no longer be available to assign or add to rotations.`,
        confirmText: verb,
        isDangerous: !active,
      },
      // Not awaited, so the dialog closes at once and cannot be confirmed twice.
      () => {
        void change();
      },
    );
  };

  const setAll = (rows: Template[], active: boolean) =>
    setActive(rows, active, () => apply(rows, (t) => apiClient.setShiftTemplateActive(t.id, active)));

  /** One switch leaves the ticked rows as they are. */
  const toggle = (template: Template, active: boolean) =>
    setActive([template], active, async () => {
      setBusy(true);
      setError('');
      try {
        await apiClient.setShiftTemplateActive(template.id, active);
        await reload();
      } catch (err) {
        setError(`${template.name}: ${getErrorMessage(err, 'Could not change the shift')}`);
      }
      setBusy(false);
    });

  const remove = (rows: Template[]) =>
    confirm(
      {
        title: rows.length === 1 ? `Delete ${rows[0].name}?` : `Delete ${rows.length} shifts?`,
        message: `${rows.length === 1 ? 'It' : 'They'} will no longer be listed or available to assign. Past schedules keep ${rows.length === 1 ? 'it' : 'them'}.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      () => {
        void apply(rows, (t) => apiClient.removeShiftTemplate(t.id));
      },
    );

  const button = 'px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50';

  const actions = (t: Template) => (
    <ActionButtons
      onEdit={() => router.push(`${LIST}/${t.id}/edit`)}
      editTitle={`Edit ${t.name}`}
      editLabel="Edit"
      onDelete={() => remove([t])}
      deleteTitle={`Delete ${t.name}`}
      deleteLabel="Delete"
    />
  );
  const statusSwitch = (t: Template) => (
    <Switch checked={t.is_active} disabled={busy} onChange={(on) => toggle(t, on)} label={`${t.name} is ${t.is_active ? 'active' : 'inactive'}`} />
  );
  const togglePick = (id: string) =>
    setPicked((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <div className="p-8 space-y-4">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Shift templates</h2>
          <p className="text-gray-600 mt-1">
            Reusable shifts. Schedules and rotations will be built from these. {shown.length} of {templates.length} shown.
          </p>
        </div>
        <button
          onClick={() => router.push(`${LIST}/new`)}
          disabled={!scope.companyId}
          className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
        >
          + New template
        </button>
      </div>

      {((!scope.companyId && scope.hint) || scope.error || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {scope.error || error || scope.hint}
        </div>
      )}

      <div className="flex flex-wrap gap-1 border-b border-gray-200">
        {STATUS_TABS.map(([key, title]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setStatus(key);
              setPicked(new Set());
            }}
            className={`px-4 py-3 text-sm font-semibold border-b-2 ${status === key ? 'border-indigo-700 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
            {title} <span className="font-normal">{templates.filter((t) => inStatus(t, key)).length}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or break" aria-label="Search shifts" className={`${field} w-72`} />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type" className={field}>
          <option value="">All types</option>
          {types.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        {/* Kept in the address, so "View shifts" on a break policy arrives already filtered. */}
        <select
          value={policyFilter ?? ''}
          onChange={(e) => router.replace(e.target.value ? `${LIST}?policy=${e.target.value}` : LIST)}
          aria-label="Break policy"
          className={field}
        >
          <option value="">All break policies</option>
          {policies.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <div className="ml-auto flex rounded-lg border border-gray-300 bg-white overflow-hidden">
          {VIEWS.map(([view, title]) => (
            <button
              key={view}
              type="button"
              onClick={() => setLayout(view)}
              aria-pressed={layout === view}
              className={`px-5 py-2.5 text-sm font-semibold ${layout === view ? 'bg-indigo-100 text-indigo-800' : 'text-gray-900 hover:bg-gray-50'}`}
            >
              {title}
            </button>
          ))}
        </div>
      </div>

      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-indigo-100">
          <p className="text-sm font-bold text-gray-900">
            {chosen.length} {chosen.length === 1 ? 'shift' : 'shifts'} selected
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {switchedOff.length > 0 && (
              <button type="button" className={button} disabled={busy} onClick={() => setAll(switchedOff, true)}>
                Activate
              </button>
            )}
            {switchedOn.length > 0 && (
              <button type="button" className={button} disabled={busy} onClick={() => setAll(switchedOn, false)}>
                Deactivate
              </button>
            )}
            <button type="button" className={`${button} !text-red-700`} disabled={busy} onClick={() => remove(chosen)}>
              Delete
            </button>
            <button type="button" className={button} onClick={() => setPicked(new Set())}>
              Deselect
            </button>
          </div>
        </div>
      )}

      {layout === 'cards' && !loading && shown.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {shown.map((t) => (
            <div
              key={t.id}
              onDoubleClick={(e) => {
                if (!(e.target as HTMLElement).closest('input, button, a')) router.push(`${LIST}/${t.id}/edit`);
              }}
              className={`flex flex-col rounded-xl border bg-white p-5 ${picked.has(t.id) ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-gray-200'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold text-indigo-700 min-w-0">
                  <span aria-hidden className="w-3 h-3 shrink-0 rounded" style={{ backgroundColor: shiftColour(t) }} />
                  <span className="truncate">{t.name}</span>
                </p>
                <input type="checkbox" aria-label={`Select ${t.name}`} checked={picked.has(t.id)} onChange={() => togglePick(t.id)} className="w-5 h-5 shrink-0 accent-indigo-600" />
              </div>
              <p className="mt-1 text-sm text-gray-900">{planned(t)}</p>
              <p className="text-xs text-gray-500">
                {typeOf(t)} · {hoursText(t.summary.counted_minutes)} counted
              </p>
              <p className="mt-2 text-xs text-gray-500">Breaks: {breaksOf(t)}</p>
              <div className="mt-auto pt-3">
                <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                  <span className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                    {statusSwitch(t)}
                    {t.is_active ? 'Active' : 'Inactive'}
                  </span>
                  {actions(t)}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          selection={{ picked, onChange: setPicked, label: (t) => `Select ${t.name}` }}
          onRowOpen={(t) => router.push(`${LIST}/${t.id}/edit`)}
          rows={shown}
          rowKey={(t) => t.id}
          loading={loading}
          empty={empty}
          columns={[
            {
              header: 'Template',
              sortValue: (t) => t.name,
              className: 'font-semibold text-gray-900',
              cell: (t) => (
                <span className="flex items-center gap-2">
                  <span aria-hidden className="w-3 h-3 shrink-0 rounded" style={{ backgroundColor: shiftColour(t) }} />
                  {t.name}
                </span>
              ),
            },
            { header: 'Type', sortValue: typeOf, cell: typeOf },
            { header: 'Planned time', cell: (t) => planned(t) },
            { header: 'Breaks', cell: breaksOf },
            { header: 'Counted', sortValue: (t) => String(t.summary.counted_minutes), cell: (t) => hoursText(t.summary.counted_minutes) },
            { header: 'Active', sortValue: (t) => (t.is_active ? 'Yes' : 'No'), cell: statusSwitch },
            { header: 'Actions', cell: actions },
          ]}
        />
      )}
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
