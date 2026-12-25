'use client';

import ActionButtons from '@/components/ActionButtons';

export default function CalendarFeedsPage() {
  const handleEdit = (id: number) => alert('Copied!');
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) alert('Deleted!');
  };

  const feeds = [
    { id: 1, name: 'Company Calendar', url: 'https://hrms.example.com/calendar/company', active: true },
    { id: 2, name: 'Holiday Calendar', url: 'https://hrms.example.com/calendar/holidays', active: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">iCalendar Feeds</h2>
        <p className="text-gray-600">Configure calendar feeds for integration with external calendars</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Calendar Feed
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Feed Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">URL</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {feeds.map((feed) => (
                <tr key={feed.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{feed.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 font-mono text-xs">{feed.url}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Active</span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(feed.id)}
                      onDelete={() => handleDelete(feed.id)}
                      editTitle="Copy URL"
                      editIcon="📋"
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
