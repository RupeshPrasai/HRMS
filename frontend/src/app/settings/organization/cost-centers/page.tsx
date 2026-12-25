'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';

export default function CostCentersSettingsPage() {
  const [costCenters, setCostCenters] = useState([
    {
      id: 1,
      name: 'Sales Operations',
      code: 'CC-SALES-001',
      status: 'Active',
      manager: 'James Martin',
      budget: '$500,000',
      spent: '$425,000',
    },
    {
      id: 2,
      name: 'Technology Infrastructure',
      code: 'CC-TECH-001',
      status: 'Active',
      manager: 'Rachel Green',
      budget: '$750,000',
      spent: '$620,000',
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    manager: '',
    budget: '',
  });

  const handleAddCostCenter = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.code) {
      if (editingId) {
        setCostCenters(costCenters.map(c => c.id === editingId ? { ...c, name: formData.name, code: formData.code, manager: formData.manager, budget: formData.budget } : c));
        alert('Updated!');
      } else {
        setCostCenters([...costCenters, { id: Date.now(), name: formData.name, code: formData.code, status: 'Active', manager: formData.manager, budget: formData.budget, spent: '$0' }]);
        alert('Added!');
      }
      setFormData({ name: '', code: '', manager: '', budget: '' });
      setEditingId(null);
      setShowForm(false);
    }
  };

  const handleEdit = (id: number) => {
    const cc = costCenters.find(c => c.id === id);
    if (cc) {
      setFormData({ name: cc.name, code: cc.code, manager: cc.manager, budget: cc.budget });
      setEditingId(id);
      setShowForm(true);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm('Delete?')) {
      setCostCenters(costCenters.filter(c => c.id !== id));
      alert('Deleted!');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Cost Centers</h2>
          <p className="text-gray-600 mt-1">Manage budgets and cost allocation centers</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Add Cost Center
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleAddCostCenter} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Cost Center Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter cost center name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="Enter cost center code"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Manager</label>
                <input
                  type="text"
                  value={formData.manager}
                  onChange={(e) => setFormData({ ...formData, manager: e.target.value })}
                  placeholder="Enter manager name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Annual Budget</label>
                <input
                  type="text"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  placeholder="Enter budget (e.g., $500,000)"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
              >
                Add Cost Center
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
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Cost Center Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Manager</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Budget</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Spent</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {costCenters.map((center) => (
              <tr key={center.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{center.name}</td>
                <td className="px-6 py-4 text-gray-600">{center.code}</td>
                <td className="px-6 py-4 text-gray-600">{center.manager}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold text-xs rounded-full">
                    {center.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-600 font-semibold">{center.budget}</td>
                <td className="px-6 py-4 text-gray-600">{center.spent}</td>
                <td className="px-6 py-4">
                  <ActionButtons
                    onEdit={() => handleEdit(center.id)}
                    onDelete={() => handleDelete(center.id)}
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
