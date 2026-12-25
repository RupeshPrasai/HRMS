'use client';

export default function ApprovalWorkflowPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Approval Workflow</h2>
        <p className="text-gray-600">Configure the approval process for time off requests</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Primary Approver</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option>Direct Manager</option>
              <option>Department Head</option>
              <option>HR Manager</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Secondary Approver</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option>Department Head</option>
              <option>HR Manager</option>
              <option>None</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
              <div>
                <p className="font-medium text-gray-900">Auto-approve if no conflicts</p>
                <p className="text-sm text-gray-600">Automatically approve if no coverage conflicts exist</p>
              </div>
            </label>
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
              <div>
                <p className="font-medium text-gray-900">Notify team members</p>
                <p className="text-sm text-gray-600">Send notifications to team when leave is approved</p>
              </div>
            </label>
          </div>

          <div className="pt-4 border-t border-gray-200 flex gap-3">
            <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
              Save Workflow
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
