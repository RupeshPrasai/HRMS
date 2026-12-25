'use client';

import ActionButtons from '@/components/ActionButtons';

export default function LeaveTypesPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const leaveTypes = [
    { id: 1, name: 'Paid Time Off', abbr: 'PTO', maxDays: 20, carryover: 5 },
    { id: 2, name: 'Sick Leave', abbr: 'SL', maxDays: 10, carryover: 0 },
    { id: 3, name: 'Parental Leave', abbr: 'PL', maxDays: 90, carryover: 0 },
    { id: 4, name: 'Unpaid Leave', abbr: 'UL', maxDays: 30, carryover: 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Leave Types</h2>
        <p className="text-gray-600">Configure different types of leave available to employees</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Leave Type
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Leave Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Abbreviation</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Max Days/Year</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Carryover Days</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {leaveTypes.map((leave) => (
                <tr key={leave.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{leave.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{leave.abbr}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{leave.maxDays}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{leave.carryover}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(leave.id)}
                      onDelete={() => handleDelete(leave.id)}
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
