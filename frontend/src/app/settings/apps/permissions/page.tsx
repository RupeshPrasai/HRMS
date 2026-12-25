'use client';

import ActionButtons from '@/components/ActionButtons';

export default function AppPermissionsPage() {
  const handleDelete = (id: number) => {
    if (confirm('Revoke?')) alert('Revoked!');
  };

  const permissions = [
    { id: 1, app: 'Google Workspace', permission: 'Calendar Access', granted: true },
    { id: 2, app: 'Google Workspace', permission: 'Contacts Access', granted: true },
    { id: 3, app: 'Slack', permission: 'Send Messages', granted: true },
    { id: 4, app: 'Slack', permission: 'Read Channel', granted: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">App Permissions</h2>
        <p className="text-gray-600">Manage permissions granted to integrated applications</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Application</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Permission</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {permissions.map((perm) => (
                <tr key={perm.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{perm.app}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{perm.permission}</td>
                  <td className="px-6 py-4 text-sm">
                    <input type="checkbox" checked={perm.granted} readOnly className="w-4 h-4" />
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      showEdit={false}
                      onDelete={() => handleDelete(perm.id)}
                      deleteTitle="Revoke"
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
