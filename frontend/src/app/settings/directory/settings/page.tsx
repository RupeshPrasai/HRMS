'use client';

import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { AUDIENCES, Audience, DIRECTORY_CHANGED, DirectoryConfig, FIELD_GROUPS } from '@/lib/directory';
import { PageLoader } from '@/components/PageLoader';
import { ToastContainer, useToast } from '@/components/Toast';
import { useAuthStore } from '@/stores/authStore';
import Directory from '@/app/hr/people/employees/directory';

const SAMPLE = {
  id: 'sample',
  firstName: 'Pandrew',
  lastName: 'Panderson',
  name: 'Pandrew Panderson',
  title: 'Accountant',
  department: 'Finance',
  division: 'Division D',
  photo: null,
  place: 'Location',
  timeZone: 'Asia/Kathmandu',
  email: 'jackson.graham@example.com',
  workPhone: '(225) 555-0118',
  extension: '123',
  mobile: '(225) 555-0118',
  linkedin: 'https://linkedin.com',
  twitter: 'https://twitter.com',
  facebook: 'https://facebook.com',
  manager: 'Manager',
  directReports: 4,
  status: '',
};

const pick = (r: { data: DirectoryConfig }): DirectoryConfig => {
  const { orgChartEnabled, orgChartAudience, directoryEnabled, directoryAudience, fields } = r.data;
  return { orgChartEnabled, orgChartAudience, directoryEnabled, directoryAudience, fields };
};

export default function DirectorySettingsPage() {
  // Only the superuser may change these; the server enforces the same rule.
  const canEdit = useAuthStore((s) => !!s.user?.roles?.includes('Admin'));
  const [saved, setSaved] = useState<DirectoryConfig | null>(null);
  const [form, setForm] = useState<DirectoryConfig | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => {
    apiClient.getDirectorySettings()
      .then((r) => {
        setSaved(pick(r));
        setForm(pick(r));
      })
      .catch((e) => setError(getErrorMessage(e, 'Failed to load the directory settings')));
  }, []);

  if (!form) return error ? <p className="text-sm text-red-700">{error}</p> : <PageLoader />;

  const set = (changes: Partial<DirectoryConfig>) => setForm({ ...form, ...changes });
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const next = pick(await apiClient.saveDirectorySettings(form));
      setSaved(next);
      setForm(next);
      addToast('Directory settings saved', 'success');
      // The sidebar of the surrounding page reads the settings too.
      window.parent.dispatchEvent(new Event(DIRECTORY_CHANGED));
    } catch (e) {
      setError(getErrorMessage(e, 'Failed to save the directory settings'));
    }
    setBusy(false);
  };

  const check = 'w-4 h-4 accent-indigo-600';
  const access = (label: string, checked: boolean, onCheck: (v: boolean) => void, audience: Audience, onAudience: (v: Audience) => void) => (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3 mt-4 text-sm">
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" className={check} checked={checked} disabled={!canEdit} onChange={(e) => onCheck(e.target.checked)} />
        {label}
      </label>
      <label className="flex items-center gap-3">
        <span className="text-xs font-medium">Access Level Groups</span>
        <select value={audience} disabled={!canEdit || !checked} onChange={(e) => onAudience(e.target.value as Audience)} className="w-44 px-3 py-2 border border-gray-300 rounded-lg bg-white disabled:opacity-50">
          {AUDIENCES.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </label>
    </div>
  );

  return (
    <div className="max-w-4xl">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <h2 className="text-2xl font-bold text-gray-900 pb-4 border-b border-gray-200">Company Directory</h2>

      <section className="py-6 border-b border-gray-200">
        <h3 className="text-lg font-bold text-indigo-800">Company Org Chart</h3>
        <p className="text-sm text-gray-600">Provide a handy map of your organization for employees to reference.</p>
        {access('Enable Company Org Chart', form.orgChartEnabled, (v) => set({ orgChartEnabled: v }), form.orgChartAudience, (v) => set({ orgChartAudience: v }))}
      </section>

      <section className="py-6">
        <h3 className="text-lg font-bold text-indigo-800">Company Directory</h3>
        <p className="text-sm text-gray-600">Make it easy for employees to find and connect with the right people.</p>
        {access('Enable Company Directory', form.directoryEnabled, (v) => set({ directoryEnabled: v }), form.directoryAudience, (v) => set({ directoryAudience: v }))}

        {form.directoryEnabled && (
          <>
            <div className="mt-5 px-4 py-3 rounded-lg bg-blue-50 text-xs">
              <p className="font-semibold text-blue-800">Choose What Employee Info to Display</p>
              <p className="text-gray-600 mt-0.5">The access level groups you selected will see these fields. Company Directory settings take priority over access level permissions.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-4">
              {FIELD_GROUPS.map((group) => (
                <fieldset key={group.title}>
                  <legend className="text-sm font-medium mb-2">{group.title}</legend>
                  {group.fields.map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 py-1 text-sm cursor-pointer">
                      <input type="checkbox" className={check} checked={form.fields[key]} disabled={!canEdit} onChange={(e) => set({ fields: { ...form.fields, [key]: e.target.checked } })} />
                      {label}
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <div className="mt-6">
              <span className="inline-block px-2 py-1 mb-2 rounded bg-gray-100 text-xs font-semibold text-gray-600">Preview</span>
              <Directory preview people={[SAMPLE]} fields={form.fields} onViewInChart={form.orgChartEnabled ? () => undefined : undefined} />
            </div>
          </>
        )}
      </section>

      {error && <p className="mb-3 text-sm text-red-700">{error}</p>}
      {canEdit ? (
        <div className="flex gap-3">
          <button type="button" disabled={busy} onClick={save} className="px-6 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50">
            Save
          </button>
          <button type="button" disabled={busy} onClick={() => setForm(saved)} className="px-6 py-2.5 bg-gray-200 text-gray-900 text-sm font-semibold rounded-lg hover:bg-gray-300">
            Cancel
          </button>
        </div>
      ) : (
        <p className="text-sm text-gray-500">Only the superuser can change these settings.</p>
      )}
    </div>
  );
}
