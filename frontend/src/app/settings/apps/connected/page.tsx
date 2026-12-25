'use client';

import ActionButtons from '@/components/ActionButtons';

export default function ConnectedAppsPage() {
  const handleEdit = (id: number) => alert('Settings for ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Disconnect?')) alert('Disconnected!');
  };

  const apps = [
    { id: 1, name: 'Google Workspace', status: 'Connected', connectedDate: '2024-01-15' },
    { id: 2, name: 'Slack', status: 'Connected', connectedDate: '2024-02-10' },
    { id: 3, name: 'Microsoft 365', status: 'Pending', connectedDate: 'N/A' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Connected Apps</h2>
        <p className="text-gray-600">Manage third-party applications integrated with your HRMS</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Connect App
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">App Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Connected Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {apps.map((app) => (
                <tr key={app.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{app.name}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      app.status === 'Connected' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {app.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{app.connectedDate}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(app.id)}
                      onDelete={() => handleDelete(app.id)}
                      editTitle="Settings"
                      deleteTitle="Disconnect"
                      editIcon="⚙️"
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
