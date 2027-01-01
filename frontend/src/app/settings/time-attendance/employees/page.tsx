'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { useAttendanceScope } from '@/lib/attendance';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import ActionButtons from '@/components/ActionButtons';
import DataTable from '@/components/DataTable';

interface Person {
  id: string;
  code: string;
  name: string;
  department: string | null;
  enrollment: { id: string; device_pin: string; start_date: string } | null;
}

interface Unmatched {
  device_pin: string;
  count: number;
  last_at: string;
}

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date());
const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

export default function EnrolmentPage() {
  const { companyId } = useAttendanceScope();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const [people, setPeople] = useState<Person[]>([]);
  const [unmatched, setUnmatched] = useState<Unmatched[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState<{ employeeId: string; pin: string; start: string } | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!companyId) {
      setPeople([]);
      setUnmatched([]);
      return;
    }
    apiClient
      .getEnrollmentOverview(companyId)
      .then((res) => {
        setPeople(res.data.employees);
        setUnmatched(res.data.unmatched);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load employees')));
  }, [companyId]);

  useEffect(() => {
    load();
  }, [load]);

  const open = (employeeId: string, pin = '', since?: string) => {
    // A PIN with punches already waiting starts from the first day of this month, so they are included.
    // Changing an existing PIN keeps its start date.
    const start = since ?? (pin && !employeeId ? `${today().slice(0, 8)}01` : today());
    setForm({ employeeId, pin, start });
    setFormError('');
    setNotice('');
  };

  const save = async () => {
    if (!form) return;
    if (!form.employeeId) return setFormError('Choose the employee.');
    if (!/^[0-9]{1,16}$/.test(form.pin)) return setFormError('The device PIN is digits only, as shown on the device.');
    if (!form.start) return setFormError('Choose the start date.');
    setSaving(true);
    try {
      const res = await apiClient.createEnrollment({ employee_id: form.employeeId, device_pin: form.pin, start_date: form.start });
      const linked = res.data.linked_punches;
      setNotice(`PIN ${form.pin} assigned.${linked ? ` ${linked} punch${linked > 1 ? 'es' : ''} already received now belong to this employee.` : ''}`);
      setForm(null);
      load();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not assign the PIN'));
    } finally {
      setSaving(false);
    }
  };

  const remove = (p: Person) =>
    confirm(
      {
        title: `Remove PIN ${p.enrollment!.device_pin} from ${p.name}?`,
        message: 'Use this for a PIN given by mistake. Punches linked through it become unmatched again; none are deleted.',
        confirmText: 'Remove PIN',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.removeEnrollment(p.enrollment!.id);
          load();
        } catch (err) {
          setError(getErrorMessage(err, 'Could not remove the PIN'));
        }
      },
    );

  const term = search.trim().toLowerCase();
  const shown = people.filter((p) => !term || `${p.name} ${p.code} ${p.enrollment?.device_pin ?? ''}`.toLowerCase().includes(term));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Employee enrolment</h2>
          <p className="text-gray-600 mt-1">Give each person the number (PIN) they are enrolled with on the attendance device.</p>
        </div>
        {companyId && (
          <button onClick={() => open('')} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700">
            + Assign PIN
          </button>
        )}
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 text-sm">{error}</div>}
      {notice && <div className="bg-green-50 border border-green-200 text-green-800 rounded-md px-4 py-3 text-sm">{notice}</div>}
      {!companyId && <p className="text-sm text-gray-500">Choose a company in the top bar.</p>}

      {form && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="text-sm font-medium text-gray-700">
              Employee
              <select className={input} value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
                <option value="">Choose…</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">
              Device PIN
              <input className={input} inputMode="numeric" value={form.pin} onChange={(e) => setForm({ ...form, pin: e.target.value.trim() })} />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Start date
              <input type="date" className={input} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
            </label>
          </div>
          <p className="text-xs text-gray-500">Punches under this PIN from the start date are linked to the employee, including ones already received.</p>
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3">
            <button onClick={() => setForm(null)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">Cancel</button>
            <button onClick={save} disabled={saving} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Saving…' : 'Assign'}
            </button>
          </div>
        </div>
      )}

      {unmatched.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <h3 className="font-bold text-amber-900 mb-2">PINs on devices with no employee</h3>
          <ul className="space-y-1">
            {unmatched.map((u) => (
              <li key={u.device_pin} className="flex items-center justify-between gap-3 text-sm text-amber-900">
                <span>PIN {u.device_pin}: {u.count} punch{u.count > 1 ? 'es' : ''}, last {new Date(u.last_at).toLocaleString()}</span>
                <button onClick={() => open('', u.device_pin)} className="font-semibold text-indigo-700 hover:underline">Assign</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {companyId && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
          <div className="p-3 border-b border-gray-200">
            <input className={input} placeholder="Search by name, code or PIN" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <DataTable
            bare
            rows={shown}
            rowKey={(p) => p.id}
            empty="No employees found."
            columns={[
              {
                header: 'Employee',
                sortValue: (p) => p.name,
                cell: (p) => (
                  <>
                    <div className="font-semibold text-gray-900">{p.name}</div>
                    <div className="text-xs text-gray-500">{p.code}</div>
                  </>
                ),
              },
              { header: 'Department', sortValue: (p) => p.department ?? '', cell: (p) => p.department ?? '—' },
              { header: 'Device PIN', sortValue: (p) => p.enrollment?.device_pin ?? '', className: 'font-mono text-gray-900', cell: (p) => p.enrollment?.device_pin ?? '—' },
              { header: 'Start date', sortValue: (p) => p.enrollment?.start_date ?? '', cell: (p) => p.enrollment?.start_date ?? '—' },
              {
                header: 'Actions',
                className: 'whitespace-nowrap',
                cell: (p) =>
                  p.enrollment ? (
                    <ActionButtons
                      onEdit={() => open(p.id, p.enrollment?.device_pin, p.enrollment?.start_date)}
                      editTitle={`Change the PIN of ${p.name}`}
                      editLabel="Change"
                      onDelete={() => remove(p)}
                      deleteTitle={`Remove the PIN of ${p.name}`}
                      deleteLabel="Remove"
                    />
                  ) : (
                    <button onClick={() => open(p.id)} className="text-indigo-600 font-semibold hover:underline">Assign PIN</button>
                  ),
              },
            ]}
          />
        </div>
      )}

      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
