'use client';

import ActionButtons from '@/components/ActionButtons';

export default function BillingPage() {
  const handleEdit = (id: number) => alert('View ' + id);
  const handleDelete = (id: number) => alert('Download ' + id);

  const invoices = [
    { id: 1, date: '2024-12-01', amount: '$2,999', status: 'Paid', dueDate: '2024-12-15' },
    { id: 2, date: '2024-11-01', amount: '$2,999', status: 'Paid', dueDate: '2024-11-15' },
    { id: 3, date: '2024-10-01', amount: '$2,999', status: 'Paid', dueDate: '2024-10-15' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Billing</h2>
        <p className="text-gray-600">Manage subscription and billing information</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Subscription Plan</h3>
        <div className="flex justify-between items-start mb-6 pb-6 border-b border-gray-200">
          <div>
            <p className="text-sm text-gray-600">Current Plan</p>
            <p className="text-xl font-semibold text-gray-900">Professional Annual</p>
            <p className="text-sm text-gray-600 mt-1">Renews on December 15, 2025</p>
          </div>
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium">
            Change Plan
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Invoice History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Amount</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Due Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{invoice.date}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">{invoice.amount}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                      {invoice.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{invoice.dueDate}</td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(invoice.id)}
                      onDelete={() => handleDelete(invoice.id)}
                      editTitle="View"
                      deleteTitle="Download"
                      editIcon="👁️"
                      deleteIcon="⬇️"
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
