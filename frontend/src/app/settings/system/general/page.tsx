'use client';

import { useState } from 'react';

export default function GeneralSettingsPage() {
  const [settings, setSettings] = useState({
    dateFormat: 'mm/dd/yyyy',
    numberFormat: '123,456.78',
    currency: 'USD',
    timezone: 'UTC',
    language: 'English',
    editableLineItems: true,
    employeePhotos: false,
    employeeFileUploads: true,
    genderOptions: true,
  });

  const handleToggle = (key: keyof typeof settings) => {
    setSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('General settings updated successfully!');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">General Settings</h2>
        <p className="text-gray-600 mt-1">Configure system-wide preferences and formats</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">General Preferences</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date Format</label>
                <select
                  value={settings.dateFormat}
                  onChange={(e) => setSettings({ ...settings, dateFormat: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option>mm/dd/yyyy</option>
                  <option>dd/mm/yyyy</option>
                  <option>yyyy-mm-dd</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Number Format</label>
                <select
                  value={settings.numberFormat}
                  onChange={(e) => setSettings({ ...settings, numberFormat: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option>123,456.78</option>
                  <option>123.456,78</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Default Currency</label>
                <select
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option>USD</option>
                  <option>EUR</option>
                  <option>GBP</option>
                  <option>INR</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
                <select
                  value={settings.timezone}
                  onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option>UTC</option>
                  <option>EST</option>
                  <option>CST</option>
                  <option>PST</option>
                </select>
              </div>
            </div>
          </div>

          <hr />

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Feature Settings</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">Allow editing and deleting of line items on all tables</p>
                  <p className="text-sm text-gray-600">Enable users to modify table data</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.editableLineItems}
                  onChange={() => handleToggle('editableLineItems')}
                  className="w-5 h-5 text-indigo-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">Allow employees to upload their own photos</p>
                  <p className="text-sm text-gray-600">Regardless of other permissions</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.employeePhotos}
                  onChange={() => handleToggle('employeePhotos')}
                  className="w-5 h-5 text-indigo-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">Allow employees to upload files to their Employee Uploads folder</p>
                  <p className="text-sm text-gray-600">Enable file sharing capability</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.employeeFileUploads}
                  onChange={() => handleToggle('employeeFileUploads')}
                  className="w-5 h-5 text-indigo-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">Show expanded gender options</p>
                  <p className="text-sm text-gray-600">Enable non-binary and other gender selections</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.genderOptions}
                  onChange={() => handleToggle('genderOptions')}
                  className="w-5 h-5 text-indigo-600 rounded"
                />
              </div>
            </div>
          </div>

          <hr />

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
            >
              Save Changes
            </button>
            <button
              type="button"
              className="px-6 py-2 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
