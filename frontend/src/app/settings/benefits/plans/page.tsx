'use client';

import ActionButtons from '@/components/ActionButtons';

export default function BenefitsPlansPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const plans = [
    { id: 1, name: 'Health Insurance', type: 'Medical', active: true, enrollment: 'Open' },
    { id: 2, name: '401(k) Plan', type: 'Retirement', active: true, enrollment: 'Open' },
    { id: 3, name: 'Dental Coverage', type: 'Dental', active: true, enrollment: 'Closed' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Benefits Plans</h2>
        <p className="text-gray-600">Manage employee benefits programs and enrollment</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Benefits Plan
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Plan Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Enrollment</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {plans.map((plan) => (
                <tr key={plan.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{plan.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{plan.type}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      plan.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {plan.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{plan.enrollment}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(plan.id)}
                      onDelete={() => handleDelete(plan.id)}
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
