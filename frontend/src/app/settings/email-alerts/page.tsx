'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';

export default function EmailAlertsPage() {
  const [alerts, setAlerts] = useState([
    { id: 1, name: 'New Employee Onboarded', enabled: true, recipients: 'HR Team' },
    { id: 2, name: 'Leave Request Pending', enabled: true, recipients: 'Managers' },
    { id: 3, name: 'Payroll Processed', enabled: false, recipients: 'Finance Team' },
  ]);

  const handleEdit = (id: number) => alert('Edit alert ' + id);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Email Alerts</h2>
        <p className="text-gray-600">Configure automated email notifications for important events</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Alert Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Recipients</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {alerts.map((alert) => (
                <tr key={alert.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{alert.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{alert.recipients}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      alert.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {alert.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(alert.id)}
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
