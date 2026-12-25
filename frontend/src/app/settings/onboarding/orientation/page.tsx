'use client';

export default function OrientationSchedulePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Orientation Schedule</h2>
        <p className="text-gray-600">Configure the new employee orientation program and schedule</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">Orientation Duration (days)</label>
          <input type="number" defaultValue="5" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-3">Orientation Activities</label>
          <div className="space-y-3">
            {[
              'Company Overview',
              'Office Tour',
              'HR Policies Review',
              'IT System Setup',
              'Team Introductions',
              'Role-Specific Training',
              'Safety Training',
            ].map((activity) => (
              <label key={activity} className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                <span className="text-sm text-gray-700">{activity}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200 flex gap-3">
          <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            Save Orientation Plan
          </button>
          <button className="px-6 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 font-medium">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
