'use client';

import ActionButtons from '@/components/ActionButtons';

export default function DeductionsPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const deductions = [
    { id: 1, name: 'Health Insurance', type: 'Pre-tax', rate: '5%', maxAmount: null },
    { id: 2, name: '401(k) Contribution', type: 'Pre-tax', rate: 'Variable', maxAmount: '$23,500' },
    { id: 3, name: 'Union Dues', type: 'Post-tax', rate: 'Variable', maxAmount: null },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Deductions</h2>
        <p className="text-gray-600">Configure payroll deductions and voluntary benefits</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Deduction
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Deduction Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Rate/Amount</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Max Amount</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {deductions.map((ded) => (
                <tr key={ded.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{ded.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ded.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ded.rate}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{ded.maxAmount || '-'}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(ded.id)}
                      onDelete={() => handleDelete(ded.id)}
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
