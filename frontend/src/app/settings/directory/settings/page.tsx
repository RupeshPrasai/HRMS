'use client';

import { useState } from 'react';

export default function DirectorySettingsPage() {
  const [settings, setSettings] = useState({
    publicDirectory: true,
    showPhoneNumbers: true,
    showEmailAddresses: true,
    showDepartments: true,
    showReports: false,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Company Directory</h2>
        <p className="text-gray-600">Configure employee directory visibility and settings</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="space-y-6">
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.publicDirectory}
                onChange={(e) => setSettings({ ...settings, publicDirectory: e.target.checked })}
                className="w-5 h-5 rounded"
              />
              <div>
                <p className="font-medium text-gray-900">Public Directory</p>
                <p className="text-sm text-gray-600">Allow employees to view the company directory</p>
              </div>
            </label>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showPhoneNumbers}
                onChange={(e) => setSettings({ ...settings, showPhoneNumbers: e.target.checked })}
                className="w-5 h-5 rounded"
              />
              <div>
                <p className="font-medium text-gray-900">Show Phone Numbers</p>
                <p className="text-sm text-gray-600">Display phone numbers in employee profiles</p>
              </div>
            </label>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showEmailAddresses}
                onChange={(e) => setSettings({ ...settings, showEmailAddresses: e.target.checked })}
                className="w-5 h-5 rounded"
              />
              <div>
                <p className="font-medium text-gray-900">Show Email Addresses</p>
                <p className="text-sm text-gray-600">Display email addresses in employee profiles</p>
              </div>
            </label>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showDepartments}
                onChange={(e) => setSettings({ ...settings, showDepartments: e.target.checked })}
                className="w-5 h-5 rounded"
              />
              <div>
                <p className="font-medium text-gray-900">Show Departments</p>
                <p className="text-sm text-gray-600">Display department information</p>
              </div>
            </label>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showReports}
                onChange={(e) => setSettings({ ...settings, showReports: e.target.checked })}
                className="w-5 h-5 rounded"
              />
              <div>
                <p className="font-medium text-gray-900">Show Reporting Relationships</p>
                <p className="text-sm text-gray-600">Display manager and reporting structure</p>
              </div>
            </label>
          </div>
        </div>

        <div className="mt-8 flex gap-3">
          <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            Save Changes
          </button>
          <button className="px-6 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 font-medium">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
