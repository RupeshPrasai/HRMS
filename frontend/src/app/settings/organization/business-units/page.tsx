'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';

export default function BusinessUnitsSettingsPage() {
  const [units, setUnits] = useState([
    {
      id: 1,
      name: 'Consumer Products',
      code: 'BU-001',
      status: 'Active',
      manager: 'David Wilson',
      revenue: '$2.5M',
      employees: 85,
    },
    {
      id: 2,
      name: 'Enterprise Solutions',
      code: 'BU-002',
      status: 'Active',
      manager: 'Lisa Anderson',
      revenue: '$4.2M',
      employees: 110,
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    manager: '',
  });

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.code) {
      if (editingId) {
        setUnits(units.map(u => u.id === editingId ? { ...u, name: formData.name, code: formData.code, manager: formData.manager } : u));
        alert('Updated!');
      } else {
        setUnits([...units, { id: Date.now(), name: formData.name, code: formData.code, status: 'Active', manager: formData.manager, revenue: '$0', employees: 0 }]);
        alert('Added!');
      }
      setFormData({ name: '', code: '', manager: '' });
      setEditingId(null);
      setShowForm(false);
    }
  };

  const handleEdit = (id: number) => {
    const unit = units.find(u => u.id === id);
    if (unit) {
      setFormData({ name: unit.name, code: unit.code, manager: unit.manager });
      setEditingId(id);
      setShowForm(true);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm('Delete this?')) {
      setUnits(units.filter(u => u.id !== id));
      alert('Deleted!');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Business Units</h2>
          <p className="text-gray-600 mt-1">Manage operating divisions and business units</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Add Business Unit
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleAddUnit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Business Unit Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter business unit name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="Enter code"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Unit Manager</label>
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
                Add Business Unit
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
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Unit Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Manager</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Revenue</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Employees</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {units.map((unit) => (
              <tr key={unit.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{unit.name}</td>
                <td className="px-6 py-4 text-gray-600">{unit.code}</td>
                <td className="px-6 py-4 text-gray-600">{unit.manager}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold text-xs rounded-full">
                    {unit.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-600 font-semibold">{unit.revenue}</td>
                <td className="px-6 py-4 text-gray-600">{unit.employees}</td>
                <td className="px-6 py-4">
                  <ActionButtons
                    onEdit={() => handleEdit(unit.id)}
                    onDelete={() => handleDelete(unit.id)}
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
