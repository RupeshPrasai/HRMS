'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';

export default function DivisionsSettingsPage() {
  const [divisions, setDivisions] = useState([
    {
      id: 1,
      name: 'Sales Division',
      code: 'SALES',
      status: 'Active',
      manager: 'John Smith',
      employees: 45,
    },
    {
      id: 2,
      name: 'Operations Division',
      code: 'OPS',
      status: 'Active',
      manager: 'Sarah Johnson',
      employees: 32,
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    manager: '',
  });

  const handleAddDivision = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.code) {
      setDivisions([
        ...divisions,
        {
          id: Date.now(),
          name: formData.name,
          code: formData.code,
          status: 'Active',
          manager: formData.manager,
          employees: 0,
        },
      ]);
      setFormData({ name: '', code: '', manager: '' });
      setShowForm(false);
      alert('Division added successfully!');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Divisions</h2>
          <p className="text-gray-600 mt-1">Manage organizational divisions and business units</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Add Division
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleAddDivision} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Division Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter division name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Division Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="Enter division code"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Division Manager</label>
                <input
                  type="text"
                  value={formData.manager}
                  onChange={(e) => setFormData({ ...formData, manager: e.target.value })}
                  placeholder="Enter manager name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
              >
                Add Division
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-2 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Division Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Manager</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Employees</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {divisions.map((division) => (
              <tr key={division.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{division.name}</td>
                <td className="px-6 py-4 text-gray-600">{division.code}</td>
                <td className="px-6 py-4 text-gray-600">{division.manager}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold text-xs rounded-full">
                    {division.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-600">{division.employees}</td>
                <td className="px-6 py-4">
                  <ActionButtons
                    onEdit={() => handleEdit(div.id)}
                    onDelete={() => handleDelete(div.id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
