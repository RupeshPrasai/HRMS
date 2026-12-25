'use client';

export default function PayrollSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Payroll Settings</h2>
        <p className="text-gray-600">Configure payroll processing rules and defaults</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Pay Period End Day</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option>Friday</option>
              <option>Saturday</option>
              <option>Sunday</option>
              <option>Monday</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Pay Day (Days after period end)</label>
            <input type="number" defaultValue="3" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
              <div>
                <p className="font-medium text-gray-900">Auto Process Payroll</p>
                <p className="text-sm text-gray-600">Automatically generate and process payroll</p>
              </div>
            </label>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
              <div>
                <p className="font-medium text-gray-900">Include Tips and Bonuses</p>
                <p className="text-sm text-gray-600">Process tips and bonuses in payroll</p>
              </div>
            </label>
          </div>

          <div className="pt-4 border-t border-gray-200 flex gap-3">
            <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
              Save Changes
            </button>
            <button className="px-6 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 font-medium">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
