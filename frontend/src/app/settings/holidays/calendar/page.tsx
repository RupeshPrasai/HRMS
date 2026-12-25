'use client';

import ActionButtons from '@/components/ActionButtons';

export default function HolidayCalendarPage() {
  const handleEdit = (id: number) => alert('Edit ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const holidays = [
    { id: 1, name: 'New Year\'s Day', date: '2025-01-01', region: 'All' },
    { id: 2, name: 'Martin Luther King Jr. Day', date: '2025-01-20', region: 'USA' },
    { id: 3, name: 'Presidents Day', date: '2025-02-17', region: 'USA' },
    { id: 4, name: 'Memorial Day', date: '2025-05-26', region: 'USA' },
    { id: 5, name: 'Independence Day', date: '2025-07-04', region: 'USA' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Holiday Calendar</h2>
        <p className="text-gray-600">Manage company holidays and regional observances</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Holiday
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Holiday Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Region</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {holidays.map((holiday) => (
                <tr key={holiday.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{holiday.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{holiday.date}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{holiday.region}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(holiday.id)}
                      onDelete={() => handleDelete(holiday.id)}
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
