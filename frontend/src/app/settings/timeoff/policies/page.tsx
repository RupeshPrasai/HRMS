'use client';

import ActionButtons from '@/components/ActionButtons';

export default function TimeOffPoliciesPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const policies = [
    { id: 1, name: 'Standard PTO Policy', appliesToRoles: 'All Employees', accrualType: 'Monthly', active: true },
    { id: 2, name: 'Executive Time Off', appliesToRoles: 'Executives', accrualType: 'Annual', active: true },
    { id: 3, name: 'Part-time Employees', appliesToRoles: 'Part-time Staff', accrualType: 'Hourly', active: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Time Off Policies</h2>
        <p className="text-gray-600">Configure policies for leave requests and time off</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Create Policy
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Policy Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Applies To</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Accrual Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {policies.map((policy) => (
                <tr key={policy.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{policy.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{policy.appliesToRoles}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{policy.accrualType}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                      {policy.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(policy.id)}
                      onDelete={() => handleDelete(policy.id)}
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
