'use client';

export default function ApplicationSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Settings</h2>
        <p className="text-gray-600">Configure the application process and requirements</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Required Fields</label>
            <div className="space-y-3">
              {['First Name', 'Last Name', 'Email', 'Phone', 'Resume', 'Cover Letter'].map((field) => (
                <label key={field} className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                  <span className="text-sm text-gray-700">{field}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Application Deadline (days)</label>
            <input type="number" defaultValue="30" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
              <div>
                <p className="font-medium text-gray-900">Auto-screen applications</p>
                <p className="text-sm text-gray-600">Use AI to automatically screen applications</p>
              </div>
            </label>
          </div>

          <div className="pt-4 border-t border-gray-200 flex gap-3">
            <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
              💾 Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
