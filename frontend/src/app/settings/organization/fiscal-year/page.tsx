'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import { ToastContainer, useToast } from '@/components/Toast';
import DatePicker from '@/components/DatePicker';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import { ActionIcon } from '@/components/ActionButtons';

interface MonthRow {
  month_no: number;
  display_name: string;
  start_date: string;
  end_date: string;
}

interface FiscalYear {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  applicable_from: string;
  applicable_to: string;
  category: string;
  months: MonthRow[];
}

interface Organization {
  id: string;
  name: string;
  companies?: { id: string }[];
}

interface FormState {
  name: string;
  start_date: string;
  end_date: string;
  applicable_from: string;
  applicable_to: string;
  category: string;
  advanced: boolean;
  months: MonthRow[];
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const day = (iso: string) => iso.slice(0, 10);

// Date helpers work on YYYY-MM-DD strings in UTC so time zones never shift a day.
const parse = (d: string) => {
  const [y, m, dd] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd));
};
const fmt = (d: Date) => d.toISOString().slice(0, 10);

function addMonths(date: string, months: number): string {
  const d = parse(date);
  const day0 = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day0, lastDay));
  return fmt(target);
}

function addDays(date: string, days: number): string {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fmt(d);
}

const yearEnd = (start: string) => addDays(addMonths(start, 12), -1);

function generateMonths(start: string): MonthRow[] {
  return Array.from({ length: 12 }, (_, i) => {
    const s = addMonths(start, i);
    return {
      month_no: i + 1,
      display_name: MONTH_NAMES[parse(s).getUTCMonth()],
      start_date: s,
      end_date: addDays(addMonths(start, i + 1), -1),
    };
  });
}

const ordinal = (n: number) => {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
  return `${n}${suffix} Month`;
};

const blankForm = (): FormState => ({
  name: '',
  start_date: '',
  end_date: '',
  applicable_from: '',
  applicable_to: '',
  category: '',
  advanced: false,
  months: [],
});

const toForm = (fy: FiscalYear): FormState => ({
  name: fy.name,
  start_date: day(fy.start_date),
  end_date: day(fy.end_date),
  applicable_from: day(fy.applicable_from),
  applicable_to: day(fy.applicable_to),
  category: fy.category,
  advanced: false,
  months: fy.months.map((m) => ({
    ...m,
    start_date: day(m.start_date),
    end_date: day(m.end_date),
  })),
});

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-gray-50 disabled:text-gray-400';
const labelClass = 'block text-xs font-medium text-gray-600 mb-1';

export default function FiscalYearPage() {
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [years, setYears] = useState<FiscalYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [modal, setModal] = useState<{ editing?: FiscalYear } | null>(null);
  const [form, setForm] = useState<FormState>(blankForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const org =
    organizations.find((o) =>
      selectedCompanyId.startsWith(ORG_PREFIX)
        ? ORG_PREFIX + o.id === selectedCompanyId
        : (o.companies || []).some((c) => c.id === selectedCompanyId)
    ) || organizations[0];

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    if (isHydrated && isAuthenticated) {
      apiClient
        .getOrganizations()
        .then((res) => setOrganizations(res.data))
        .catch((err) => {
          setError(getErrorMessage(err, 'Failed to load organizations'));
          setLoading(false);
        });
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    if (org?.id) loadYears(org.id);
  }, [org?.id]);

  useEffect(() => {
    if (menuId === null) return;
    const close = () => setMenuId(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [menuId]);

  const loadYears = async (orgId: string) => {
    try {
      setLoading(true);
      const res = await apiClient.getFiscalYears(orgId);
      setYears(res.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load fiscal years'));
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setForm(blankForm());
    setFormError('');
    setModal({});
  };

  const openEdit = (fy: FiscalYear) => {
    setForm(toForm(fy));
    setFormError('');
    setModal({ editing: fy });
  };

  const setStart = (start: string) => {
    if (!start) {
      setForm((f) => ({ ...f, start_date: '', end_date: '', applicable_from: '', applicable_to: '', months: [] }));
      return;
    }
    const end = yearEnd(start);
    setForm((f) => ({
      ...f,
      start_date: start,
      end_date: end,
      applicable_from: start,
      applicable_to: end,
      months: generateMonths(start),
    }));
  };

  const updateMonth = (index: number, patch: Partial<MonthRow>) =>
    setForm((f) => ({ ...f, months: f.months.map((m, i) => (i === index ? { ...m, ...patch } : m)) }));

  const removeMonth = (index: number) =>
    setForm((f) => ({
      ...f,
      months: f.months.filter((_, i) => i !== index).map((m, i) => ({ ...m, month_no: i + 1 })),
    }));

  const addMonthAfter = (index: number) =>
    setForm((f) => {
      const prev = f.months[index];
      const start = addDays(prev.end_date, 1);
      const months = [...f.months];
      months.splice(index + 1, 0, {
        month_no: 0,
        display_name: '',
        start_date: start,
        end_date: '',
      });
      return { ...f, months: months.map((m, i) => ({ ...m, month_no: i + 1 })) };
    });

  const handleSave = async () => {
    if (!org) return;
    if (!form.name.trim()) return setFormError('Fiscal Year Name is required');
    if (!form.start_date) return setFormError('Start Date is required');
    if (!form.category) return setFormError('Category is required');
    if (!form.applicable_to) return setFormError('Applicable To is required');
    const incomplete = form.months.find((m) => !m.display_name.trim() || !m.start_date || !m.end_date);
    if (incomplete) {
      return setFormError(`${ordinal(incomplete.month_no)}: display name, start date and end date are required`);
    }

    const payload = {
      name: form.name.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      applicable_from: form.applicable_from,
      applicable_to: form.applicable_to,
      category: form.category,
      months: form.months,
    };

    try {
      setSaving(true);
      if (modal?.editing) {
        await apiClient.updateFiscalYear(org.id, modal.editing.id, payload);
        addToast(`Fiscal year "${payload.name}" updated successfully!`, 'success');
      } else {
        await apiClient.createFiscalYear(org.id, payload);
        addToast(`Fiscal year "${payload.name}" created successfully!`, 'success');
      }
      setModal(null);
      await loadYears(org.id);
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to save fiscal year');
      setFormError(message);
      addToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (fy: FiscalYear) => {
    confirm(
      {
        title: 'Delete Fiscal Year',
        message: `Are you sure you want to delete "${fy.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteFiscalYear(org!.id, fy.id);
          addToast('Fiscal year deleted successfully!', 'success');
          await loadYears(org!.id);
        } catch (err) {
          addToast(getErrorMessage(err, 'Failed to delete fiscal year'), 'error');
        }
      }
    );
  };

  return (
    <div className="space-y-6 p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-bold text-gray-900">📅 Fiscal Year</h2>
            <p className="text-sm text-gray-500">
              Create fiscal years{org ? ` for ${org.name}` : ''}
            </p>
          </div>
          <button
            onClick={openCreate}
            disabled={!org}
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
          >
            Create New
          </button>
        </div>

        {error && <div className="m-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}

        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs font-semibold text-gray-700">
            <tr>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Start Date</th>
              <th className="px-6 py-3">End Date</th>
              <th className="px-6 py-3">Category</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-10"><PageLoader className="py-6" /></td>
              </tr>
            ) : years.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-gray-500">
                  No fiscal years yet. Click "Create New" to add one.
                </td>
              </tr>
            ) : (
              years.map((fy) => (
                <tr key={fy.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-3">
                    <button onClick={() => openEdit(fy)} className="text-indigo-600 hover:underline">
                      {fy.name}
                    </button>
                  </td>
                  <td className="px-6 py-3 text-gray-700">{day(fy.start_date)}</td>
                  <td className="px-6 py-3 text-gray-700">{day(fy.end_date)}</td>
                  <td className="px-6 py-3 text-indigo-600">{fy.category}</td>
                  <td className="px-6 py-3 text-right relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuId(menuId === fy.id ? null : fy.id);
                      }}
                      className="px-2 py-1 rounded hover:bg-gray-200 text-gray-600 font-bold"
                      title="Actions"
                    >
                      ⋮
                    </button>
                    {menuId === fy.id && (
                      <div className="absolute right-6 top-10 z-10 w-28 bg-white border border-gray-200 rounded-lg shadow-lg py-1 text-left">
                        <button onClick={() => openEdit(fy)} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-gray-50">
                          <ActionIcon kind="edit" /> Edit
                        </button>
                        <button onClick={() => handleDelete(fy)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-red-600 hover:bg-red-50">
                          <ActionIcon kind="delete" /> Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-500 text-right">
          {years.length} fiscal {years.length === 1 ? 'year' : 'years'}
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between px-6 py-4 border-b border-gray-200">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  📅 {modal.editing ? 'Edit Fiscal Year' : 'Create New'}
                </h3>
                <p className="text-xs text-gray-500">
                  {modal.editing ? 'Update this fiscal year' : 'Here you can create Fiscal Year'}
                </p>
              </div>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-gray-700 text-xl leading-none">
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {formError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1.6fr] gap-8" >
                <div className="space-y-5">
                  <div>
                    <label className={labelClass}>Fiscal Year Name *</label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Fiscal Year 2026/27"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Start Date *</label>
                    <DatePicker value={form.start_date} onChange={setStart} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>End Date *</label>
                    <DatePicker value={form.end_date} disabled className={inputClass} onChange={() => {}} />
                  </div>
                  <div>
                    <label className={labelClass}>Applicable From *</label>
                    <DatePicker value={form.applicable_from} disabled className={inputClass} onChange={() => {}} />
                  </div>
                  <div>
                    <label className={labelClass}>Applicable To *</label>
                    <DatePicker
                      value={form.applicable_to}
                      min={form.applicable_from || undefined}
                      onChange={(v) => setForm({ ...form, applicable_to: v })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Category *</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Select category</option>
                      <option value="Global">Global</option>
                      <option value="Company">Company</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={form.advanced}
                      onClick={() => setForm({ ...form, advanced: !form.advanced })}
                      className={`relative w-10 h-5 rounded-full transition ${form.advanced ? 'bg-indigo-600' : 'bg-gray-300'}`}
                    >
                      <span
                        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${form.advanced ? 'left-5' : 'left-0.5'}`}
                      />
                    </button>
                    <span className="text-sm text-gray-700">Advance Settings</span>
                    {form.advanced && form.start_date && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, months: generateMonths(form.start_date) })}
                        className="text-indigo-600 hover:text-indigo-800 text-sm"
                        title="Regenerate months from start date"
                      >
                        ↻ Reset months
                      </button>
                    )}
                  </div>

                  {form.months.length === 0 ? (
                    <p className="text-sm text-gray-500">Pick a start date to generate the months.</p>
                  ) : (
                    <div className="space-y-3">
                      {form.months.map((m, i) => (
                        <div key={i} className="grid grid-cols-[84px_1.3fr_1fr_1fr_auto] gap-3 items-end">
                          <span className="self-center text-xs text-center px-2 py-1.5 rounded-full bg-indigo-50 text-indigo-700">
                            {ordinal(i + 1)}
                          </span>
                          <div>
                            <label className={labelClass}>Display Name*</label>
                            <input
                              type="text"
                              value={m.display_name}
                              onChange={(e) => updateMonth(i, { display_name: e.target.value })}
                              disabled={!form.advanced}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Start Date*</label>
                            <DatePicker
                              value={m.start_date}
                              onChange={(v) => updateMonth(i, { start_date: v })}
                              disabled={!form.advanced}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>End Date*</label>
                            <DatePicker
                              value={m.end_date}
                              onChange={(v) => updateMonth(i, { end_date: v })}
                              disabled={!form.advanced}
                              className={inputClass}
                            />
                          </div>
                          <div className={`flex gap-1 pb-1.5 ${form.advanced ? '' : 'invisible'}`}>
                            <button
                              type="button"
                              onClick={() => addMonthAfter(i)}
                              className="w-7 h-7 rounded hover:bg-gray-100 text-gray-600"
                              title="Add month below"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => removeMonth(i)}
                              className="w-7 h-7 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"
                              title="Remove month"
                            >
                              🗑
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button
                onClick={() => {
                  setForm(modal.editing ? toForm(modal.editing) : blankForm());
                  setFormError('');
                }}
                className="px-4 py-2 border border-indigo-500 text-indigo-600 text-sm font-semibold rounded-lg hover:bg-indigo-50"
              >
                Clear
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : '💾 Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
