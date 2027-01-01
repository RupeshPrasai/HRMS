'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageLoader } from '@/components/PageLoader';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
import { ORG_PREFIX, useSelectedCompanyId } from '@/lib/companyScope';
import { ToastContainer, useToast } from '@/components/Toast';
import ActionButtons from '@/components/ActionButtons';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';
import HolidayForm from './HolidayForm';
import { assignedStaff, employeeCount, Holiday, payLabel, StaffMember } from './holiday';

interface Organization {
  id: string;
  name: string;
  companies?: { id: string }[];
}

const GREEN = 'text-[#0b5d2e]';
const GREEN_BG = 'bg-[#0b5d2e] hover:bg-[#094a25]';

// Holiday dates are calendar days (YYYY-MM-DD), so they are formatted in UTC to avoid shifting a day.
const formatDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export default function HolidayCalendarPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const selectedCompanyId = useSelectedCompanyId();
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();

  const [year, setYear] = useState(new Date().getFullYear());
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [copying, setCopying] = useState(false);

  const [chooserOpen, setChooserOpen] = useState(false);
  const [addMode, setAddMode] = useState<'single' | 'country'>('single');
  // When set, the add/edit form is shown as its own page in place of the list.
  const [editor, setEditor] = useState<{ editing?: Holiday } | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);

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
        .catch((err) => addToast(getErrorMessage(err, 'Failed to load organizations'), 'error'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, isAuthenticated, router]);

  const loadHolidays = async (orgId: string, y: number) => {
    try {
      setLoading(true);
      const res = await apiClient.getHolidays(orgId, y);
      setHolidays(res.data);
    } catch (err) {
      addToast(getErrorMessage(err, 'Failed to load holidays'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (org?.id) loadHolidays(org.id, year);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org?.id, year]);

  // Employees of this organization, for the "For" column and the assignment list.
  useEffect(() => {
    if (!org?.id) return;
    apiClient
      .getEmployees()
      .then((res) => setStaff(res.data.filter((e: StaffMember) => e.company?.organization_id === org.id)))
      .catch((err) => addToast(getErrorMessage(err, 'Failed to load employees'), 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org?.id]);

  const openSingle = () => {
    setChooserOpen(false);
    setEditor({});
  };

  const openEdit = (h: Holiday) => setEditor({ editing: h });

  const onSaved = async (savedYear: number) => {
    addToast(editor?.editing ? 'Holiday updated' : 'Holiday added', 'success');
    setEditor(null);
    // The date may fall in another year, so show the year the holiday was saved into.
    if (savedYear !== year) setYear(savedYear);
    else if (org) await loadHolidays(org.id, year);
  };

  const deleteHoliday = (h: Holiday) => {
    if (!org) return;
    confirm(
      {
        title: 'Delete holiday',
        message: `Delete "${h.name}" on ${formatDate(h.date)}?`,
        confirmText: 'Delete',
        isDangerous: true,
      },
      async () => {
        try {
          await apiClient.deleteHoliday(org.id, h.id);
          addToast('Holiday deleted', 'success');
          await loadHolidays(org.id, year);
        } catch (err) {
          addToast(getErrorMessage(err, 'Could not delete holiday'), 'error');
        }
      }
    );
  };

  const copyPreviousYear = async () => {
    if (!org) return;
    try {
      setCopying(true);
      const res = await apiClient.copyHolidays(org.id, year - 1, year);
      const { created, skipped } = res.data;
      addToast(
        created > 0
          ? `Copied ${created} holiday${created === 1 ? '' : 's'} from ${year - 1}${skipped ? ` (${skipped} already existed)` : ''}`
          : `All holidays from ${year - 1} are already in ${year}`,
        'success'
      );
      await loadHolidays(org.id, year);
    } catch (err) {
      addToast(getErrorMessage(err, `Could not copy holidays from ${year - 1}`), 'error');
    } finally {
      setCopying(false);
    }
  };

  // Add / Edit page
  if (editor && org) {
    return (
      <HolidayForm
        organizationId={org.id}
        holiday={editor.editing}
        staff={staff}
        onCancel={() => setEditor(null)}
        onSaved={onSaved}
      />
    );
  }

  return (
    <div className="p-8">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {/* Header: title, year switcher and Add Holiday */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 pt-6 pb-4">
          <h2 className={`text-xl font-semibold ${GREEN}`}>Holidays</h2>
          <div className="flex items-center gap-3">
            <div className="flex items-center border border-gray-300 rounded-md overflow-hidden">
              <button
                onClick={() => setYear((y) => y - 1)}
                className="px-3 py-1.5 text-gray-600 hover:bg-gray-100"
                aria-label="Previous year"
              >
                ←
              </button>
              <span className="px-4 py-1.5 text-sm font-medium text-gray-900 border-x border-gray-300 min-w-[64px] text-center">
                {year}
              </span>
              <button
                onClick={() => setYear((y) => y + 1)}
                className="px-3 py-1.5 text-gray-600 hover:bg-gray-100"
                aria-label="Next year"
              >
                →
              </button>
            </div>
            <button
              onClick={() => {
                setAddMode('single');
                setChooserOpen(true);
              }}
              disabled={!org}
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border-2 border-[#0b5d2e] ${GREEN} text-sm font-semibold hover:bg-[#0b5d2e] hover:text-white transition disabled:opacity-50`}
            >
              <span className="text-base leading-none">⊕</span> Add Holiday
            </button>
          </div>
        </div>

        {loading ? (
          <PageLoader className="py-24" />
        ) : holidays.length === 0 ? (
          <div className="flex flex-col items-center text-center px-6 py-20">
            <svg viewBox="0 0 64 64" className="w-20 h-20 mb-6" aria-hidden="true">
              <circle cx="30" cy="30" r="20" fill="#d1d5db" opacity="0.6" />
              <path
                d="M22 50 L32 28 M32 28 L26 18 M32 28 L40 20 M32 28 L44 34 M28 38 L18 34 M36 40 L48 42"
                stroke="#9ca3af"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            <h3 className="text-base font-semibold text-gray-700">No holidays have been added for {year}</h3>
            <p className="mt-2 text-xs text-gray-500 max-w-xl">
              Copying holidays from the previous year is quick and accurate. We&apos;ll adjust the dates for the current
              year, so everything stays up to date.
            </p>
            <button
              onClick={copyPreviousYear}
              disabled={copying || !org}
              className="mt-6 px-5 py-2 rounded-full border border-gray-400 text-sm text-gray-800 hover:bg-gray-50 disabled:opacity-50"
            >
              {copying ? 'Copying…' : `Copy ${year - 1} Holidays`}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-gray-200">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Holiday</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">For</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Country</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Holiday Pay</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {holidays.map((h) => (
                  <tr key={h.id} className="hover:bg-gray-50">
                    <td className={`px-6 py-4 text-sm font-medium ${GREEN}`}>{h.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 whitespace-nowrap">{formatDate(h.date)}{h.end_date ? ` – ${formatDate(h.end_date)}` : ''}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">{employeeCount(assignedStaff(h.audience, staff).length)}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{h.country || 'All countries'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{payLabel(h.pay)}</td>
                    <td className="px-6 py-4 text-sm text-right whitespace-nowrap">
                      <ActionButtons onEdit={() => openEdit(h)} onDelete={() => deleteHoliday(h)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Step 1: choose how to add */}
      {chooserOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className={`text-lg font-semibold ${GREEN}`}>Add Holiday</h3>
              <button
                onClick={() => setChooserOpen(false)}
                className="w-8 h-8 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="px-6 py-8 text-center">
              <h4 className="text-base font-semibold text-gray-900">Just a quick heads up for you</h4>
              <p className="text-sm text-gray-500 mt-1">Do you want to add a single holiday or multiple?</p>
              <div className="grid grid-cols-2 gap-4 mt-6 text-left">
                {(
                  [
                    ['single', '📅', 'Single Holiday', 'Add one holiday.'],
                    ['country', '🌐', 'Add by Country', 'Add multiple holidays for 1 or more countries.'],
                  ] as const
                ).map(([mode, icon, title, note]) => {
                  const chosen = addMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setAddMode(mode)}
                      aria-pressed={chosen}
                      className={`flex gap-4 p-4 rounded-lg border-2 text-left transition ${
                        chosen ? 'border-[#0b5d2e] bg-green-50/40' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${chosen ? 'bg-[#0b5d2e] text-white' : 'bg-gray-100'}`}>
                        {icon}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-gray-900">{title}</span>
                        <span className="block text-xs text-gray-500 mt-1">{note}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
              <button
                onClick={() => setChooserOpen(false)}
                className="px-4 py-2 text-sm text-[#1e40af] hover:underline"
              >
                Cancel
              </button>
              <button
                onClick={openSingle}
                disabled={addMode === 'country'}
                className={`px-5 py-2 text-sm rounded-full text-white disabled:opacity-50 disabled:cursor-not-allowed ${GREEN_BG}`}
              >
                {addMode === 'country' ? 'Coming soon' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
