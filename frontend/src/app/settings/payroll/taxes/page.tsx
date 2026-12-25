'use client';

import ActionButtons from '@/components/ActionButtons';

export default function TaxSettingsPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);

  const taxConfigs = [
    { id: 1, type: 'Federal Income Tax', rate: '12%', deductible: true },
    { id: 2, type: 'Social Security', rate: '6.2%', deductible: true },
    { id: 3, type: 'Medicare', rate: '1.45%', deductible: true },
    { id: 4, type: 'State Income Tax', rate: '5%', deductible: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Tax Settings</h2>
        <p className="text-gray-600">Configure tax withholding and deduction settings</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Tax Config
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Tax Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Rate</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Deductible</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {taxConfigs.map((tax) => (
                <tr key={tax.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{tax.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{tax.rate}</td>
                  <td className="px-6 py-4 text-sm">
                    <input type="checkbox" checked={tax.deductible} readOnly className="w-4 h-4" />
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(tax.id)}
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
