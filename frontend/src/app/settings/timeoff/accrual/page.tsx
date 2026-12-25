'use client';

import ActionButtons from '@/components/ActionButtons';

export default function AccrualRulesPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);

  const rules = [
    { id: 1, leaveType: 'PTO', accrualType: 'Monthly', rate: '1.67 days/month', maxAccumulation: '30 days' },
    { id: 2, leaveType: 'Sick Leave', accrualType: 'Monthly', rate: '0.83 days/month', maxAccumulation: '10 days' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Accrual Rules</h2>
        <p className="text-gray-600">Configure how leave days are accrued and accumulated</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Accrual Rule
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Leave Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Accrual Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Rate</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Max Accumulation</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{rule.leaveType}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{rule.accrualType}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{rule.rate}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{rule.maxAccumulation}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(rule.id)}
                      showDelete={false}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
