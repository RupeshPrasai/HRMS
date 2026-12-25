'use client';

import ActionButtons from '@/components/ActionButtons';

export default function PayrollSchedulesPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);

  const schedules = [
    { id: 1, name: 'Bi-weekly (Salaried)', frequency: 'Bi-weekly', payDay: 'Friday', active: true },
    { id: 2, name: 'Weekly (Hourly)', frequency: 'Weekly', payDay: 'Friday', active: true },
    { id: 3, name: 'Monthly (Executives)', frequency: 'Monthly', payDay: 'Last Day', active: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Pay Schedules</h2>
        <p className="text-gray-600">Configure payroll schedule and processing dates</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Schedule
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Schedule Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Frequency</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Pay Day</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {schedules.map((schedule) => (
                <tr key={schedule.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{schedule.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{schedule.frequency}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{schedule.payDay}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      schedule.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {schedule.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(schedule.id)}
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
