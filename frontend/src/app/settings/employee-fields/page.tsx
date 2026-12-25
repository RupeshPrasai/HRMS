'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';

export default function EmployeeFieldsPage() {
  const [fields, setFields] = useState([
    { id: 1, name: 'Employee ID', type: 'Text', required: true, visible: true },
    { id: 2, name: 'Date of Birth', type: 'Date', required: false, visible: true },
    { id: 3, name: 'Emergency Contact', type: 'Text', required: true, visible: true },
  ]);

  const handleEdit = (id: number) => alert('Edit field ' + id);
  const handleDelete = (id: number) => {
    if (confirm('Delete?')) {
      setFields(fields.filter(f => f.id !== id));
      alert('Deleted!');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Employee Fields</h2>
        <p className="text-gray-600">Customize employee record fields and data collection</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            + Add Field
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Field Name</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Type</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Required</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Visible</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {fields.map((field) => (
                <tr key={field.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{field.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{field.type}</td>
                  <td className="px-6 py-4 text-sm">
                    <input type="checkbox" checked={field.required} readOnly className="w-4 h-4" />
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <input type="checkbox" checked={field.visible} readOnly className="w-4 h-4" />
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <ActionButtons
                      onEdit={() => handleEdit(field.id)}
                      onDelete={() => handleDelete(field.id)}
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
