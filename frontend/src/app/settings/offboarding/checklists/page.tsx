'use client';

import ActionButtons from '@/components/ActionButtons';

export default function OffboardingChecklistsPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const checklists = [
    { id: 1, name: 'IT Equipment Return', department: 'IT', mandatory: true, averageDays: 2 },
    { id: 2, name: 'Access Revocation', department: 'Security', mandatory: true, averageDays: 1 },
    { id: 3, name: 'Final Paycheck', department: 'Finance', mandatory: true, averageDays: 3 },
    { id: 4, name: 'Benefits Termination', department: 'HR', mandatory: true, averageDays: 5 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Offboarding Checklists</h2>
        <p className="text-gray-600">Configure offboarding process and exit procedures</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Checklist Item
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Task Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Department</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Mandatory</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Average Days</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {checklists.map((checklist) => (
                <tr key={checklist.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{checklist.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{checklist.department}</td>
                  <td className="px-6 py-4 text-sm">
                    <input type="checkbox" checked={checklist.mandatory} readOnly className="w-4 h-4" />
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{checklist.averageDays}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(checklist.id)}
                      onDelete={() => handleDelete(checklist.id)}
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
