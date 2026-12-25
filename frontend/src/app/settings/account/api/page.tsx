'use client';

import ActionButtons from '@/components/ActionButtons';

export default function APIManagementPage() {
  const handleEdit = (id: number) => alert('View ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Revoke?')) alert('Revoked!');
  };

  const keys = [
    { id: 1, name: 'Production API Key', created: '2024-01-15', lastUsed: '2024-12-20', active: true },
    { id: 2, name: 'Development API Key', created: '2024-02-10', lastUsed: '2024-12-18', active: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">API Management</h2>
        <p className="text-gray-600">Create and manage API keys for system integrations</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Create API Key
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Key Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Created</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Last Used</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {keys.map((key) => (
                <tr key={key.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{key.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{key.created}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{key.lastUsed}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                      Active
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(key.id)}
                      onDelete={() => handleDelete(key.id)}
                      editTitle="View"
                      deleteTitle="Revoke"
                      editIcon="👁️"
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
