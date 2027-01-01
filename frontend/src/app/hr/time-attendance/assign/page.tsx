'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { WEEKDAYS } from '@/lib/shifts';
import ActionButtons from '@/components/ActionButtons';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import DataTable from '@/components/DataTable';
import { showDate, useCalendarMode } from '@/components/DatePicker';
import ScheduleView from './schedule-view';
import { Assignment, LIST, Status, STATUS_CLASS, STATUS_LABEL, statusOf, TARGET_LABEL, TargetType } from './shared';

const STATUS_TABS: [Status | 'all', string][] = [['all', 'All'], ...(Object.entries(STATUS_LABEL) as [Status, string][])];
const VIEWS = [
  ['list', 'Assignments'],
  ['schedule', 'Schedule'],
] as const;

const field = 'px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm';
const button = 'px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50';

const worksText = (a: Assignment) =>
  a.rotation_name ? `${a.rotation_name} rotation` : `${a.template_name}, ${[...a.weekdays].sort().map((d) => WEEKDAYS[d]).join(' ')}`;

export default function ShiftAssignmentsPage() {
  // Reading the address needs a Suspense boundary for the production build.
  return (
    <Suspense>
      <ShiftAssignments />
    </Suspense>
  );
}

function ShiftAssignments() {
  const router = useRouter();
  const scope = useAttendanceScope();
  const [calendar] = useCalendarMode();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Kept in the address, so a refresh or a shared link opens the same view.
  const view = useSearchParams().get('view') === 'schedule' ? 'schedule' : 'list';
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [search, setSearch] = useState('');
  const [type, setType] = useState<TargetType | ''>('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [changes, setChanges] = useState(0); // tells the schedule to load again
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();

  useEffect(() => {
    setAssignments([]);
    setPicked(new Set());
    setError('');
    const company = scope.companyId;
    if (!company) return;
    let current = true;
    setLoading(true);
    apiClient
      .getShiftAssignments(company)
      .then((res) => current && setAssignments(res.data))
      .catch((err) => current && setError(getErrorMessage(err, 'Failed to load assignments')))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [scope.companyId]);

  const term = search.trim().toLowerCase();
  const shown = assignments.filter(
    (a) =>
      (status === 'all' || statusOf(a) === status) &&
      (!type || a.target_type === type) &&
      (!term || `${a.target_name} ${worksText(a)}`.toLowerCase().includes(term)),
  );
  // Bulk actions apply only to rows on screen, never to rows hidden by a filter.
  const chosen = shown.filter((a) => picked.has(a.id));

  const removeAll = async (rows: Assignment[]) => {
    setBusy(true);
    setError('');
    const failed: { id: string; message: string }[] = [];
    for (const a of rows) {
      try {
        await apiClient.removeShiftAssignment(a.id);
      } catch (err) {
        failed.push({ id: a.id, message: `${a.target_name}: ${getErrorMessage(err, 'Could not remove the assignment')}` });
      }
    }
    await apiClient
      .getShiftAssignments(scope.companyId!)
      .then((res) => setAssignments(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load assignments')));
    setPicked(new Set(failed.map((f) => f.id)));
    if (failed.length) setError(failed.map((f) => f.message).join(' '));
    setChanges((n) => n + 1);
    setBusy(false);
  };

  const remove = (rows: Assignment[]) =>
    confirm(
      {
        title: rows.length === 1 ? `Remove the assignment for ${rows[0].target_name}?` : `Remove ${rows.length} assignments?`,
        message: 'Days already worked keep their shift. Later days follow any other assignment that applies, or have no shift.',
        confirmText: 'Remove',
        isDangerous: true,
      },
      () => {
        void removeAll(rows);
      },
    );

  return (
    <div className="p-8 space-y-4">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Assign shifts</h2>
          <p className="text-gray-600 mt-1">
            Who works which shift or rotation, from when. The most specific assignment wins: employee, then department, location, everyone.
          </p>
        </div>
        <button
          onClick={() => router.push(`${LIST}/new`)}
          disabled={!scope.companyId}
          className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
        >
          + Assign shift
        </button>
      </div>

      {((!scope.companyId && scope.hint) || scope.error || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">{scope.error || error || scope.hint}</div>
      )}

      {view === 'list' && (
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
              {title} <span className="font-normal">{assignments.filter((a) => key === 'all' || statusOf(a) === key).length}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {view === 'list' && (
          <>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search who or shift" aria-label="Search assignments" className={`${field} w-72`} />
            <select value={type} onChange={(e) => setType(e.target.value as TargetType | '')} aria-label="Assigned to" className={field}>
              <option value="">Assigned to: anyone</option>
              {(Object.keys(TARGET_LABEL) as TargetType[]).map((t) => (
                <option key={t} value={t}>{TARGET_LABEL[t]}</option>
              ))}
            </select>
          </>
        )}
        <div className="ml-auto flex rounded-lg border border-gray-300 bg-white overflow-hidden">
          {VIEWS.map(([key, title]) => (
            <button
              key={key}
              type="button"
              onClick={() => router.replace(key === 'list' ? LIST : `${LIST}?view=${key}`, { scroll: false })}
              aria-pressed={view === key}
              className={`px-5 py-2.5 text-sm font-semibold ${view === key ? 'bg-indigo-100 text-indigo-800' : 'text-gray-900 hover:bg-gray-50'}`}
            >
              {title}
            </button>
          ))}
        </div>
      </div>

      {view === 'schedule' ? (
        <ScheduleView companyId={scope.companyId} changes={changes} />
      ) : (
        <>
          {chosen.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-indigo-100">
              <p className="text-sm font-bold text-gray-900">{chosen.length} selected</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={`${button} !text-red-700`} disabled={busy} onClick={() => remove(chosen)}>
                  Remove
                </button>
                <button type="button" className={button} onClick={() => setPicked(new Set())}>
                  Deselect
                </button>
              </div>
            </div>
          )}

          <DataTable
            selection={{ picked, onChange: setPicked, label: (a) => `Select the assignment for ${a.target_name}` }}
            rows={shown}
            rowKey={(a) => a.id}
            loading={loading}
            empty={
              !scope.companyId ? (
                'Choose a company to see its assignments.'
              ) : assignments.length ? (
                'No assignments match the search or filters.'
              ) : (
                <>
                  No shifts assigned yet.{' '}
                  <Link href={`${LIST}/new`} className="font-semibold text-indigo-600 hover:underline">Assign the first one</Link>
                </>
              )
            }
            columns={[
              {
                header: 'Assigned to',
                sortValue: (a) => a.target_name,
                cell: (a) => (
                  <>
                    <div className="font-semibold text-gray-900">{a.target_name}</div>
                    <div className="text-xs text-gray-500">{a.target_type === 'COMPANY' ? 'Whole company' : TARGET_LABEL[a.target_type]}</div>
                    {a.overridden_count > 0 && (
                      <div className="text-xs font-semibold text-amber-700">
                        {a.overridden_count === 1 ? '1 person has' : `${a.overridden_count} people have`} their own assignment
                      </div>
                    )}
                  </>
                ),
              },
              {
                header: 'Works',
                sortValue: worksText,
                cell: (a) => (
                  <>
                    {worksText(a)}
                    {a.slot > 1 && <span className="ml-2 inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800">Extra shift</span>}
                    {a.works_on_holidays && <span className="ml-2 inline-block rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">Works holidays</span>}
                  </>
                ),
              },
              { header: 'From', sortValue: (a) => a.start_date, className: 'whitespace-nowrap', cell: (a) => showDate(calendar, a.start_date) },
              { header: 'Until', sortValue: (a) => a.end_date ?? '', className: 'whitespace-nowrap', cell: (a) => (a.end_date ? showDate(calendar, a.end_date) : 'Ongoing') },
              {
                header: 'Status',
                sortValue: (a) => STATUS_LABEL[statusOf(a)],
                cell: (a) => <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_CLASS[statusOf(a)]}`}>{STATUS_LABEL[statusOf(a)]}</span>,
              },
              {
                header: 'Actions',
                cell: (a) => (
                  <ActionButtons
                    showEdit={statusOf(a) !== 'ended'}
                    onEdit={() => router.push(`${LIST}/${a.id}/edit`)}
                    editTitle={`Edit the assignment for ${a.target_name}`}
                    editLabel="Edit"
                    onDelete={() => remove([a])}
                    deleteTitle={`Remove the assignment for ${a.target_name}`}
                    deleteLabel="Remove"
                  />
                ),
              },
            ]}
          />
        </>
      )}
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
