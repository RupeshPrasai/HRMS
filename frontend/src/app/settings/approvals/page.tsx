'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';

export default function ApprovalsPage() {
  const [approvalRules, setApprovalRules] = useState([
    { id: 1, name: 'Leave Approval', description: 'Approval workflow for leave requests', enabled: true },
    { id: 2, name: 'Expense Approval', description: 'Approval workflow for expense claims', enabled: true },
  ]);

  const handleEdit = (id: number) => alert('Edit rule ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) {
      setApprovalRules(approvalRules.filter(r => r.id !== id));
      alert('Deleted!');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Approvals</h2>
        <p className="text-gray-600">Configure approval workflows and rules for your organization</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Approval Rule
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Rule Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Description</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {approvalRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{rule.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{rule.description}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      rule.enabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {rule.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(rule.id)}
                      onDelete={() => handleDelete(rule.id)}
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
