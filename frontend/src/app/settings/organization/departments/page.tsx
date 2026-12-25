'use client';

import { useState } from 'react';
import ActionButtons from '@/components/ActionButtons';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import Toast, { useToast } from '@/components/Toast';

export default function DepartmentsSettingsPage() {
  const [departments, setDepartments] = useState([
    {
      id: 1,
      name: 'Sales Department',
      code: 'SALES-01',
      status: 'Active',
      division: 'Sales Division',
      head: 'Michael Brown',
      employees: 25,
    },
    {
      id: 2,
      name: 'Technical Support',
      code: 'TECH-01',
      status: 'Active',
      division: 'Operations Division',
      head: 'Emily Davis',
      employees: 18,
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    division: '',
    head: '',
  });
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: number | null; name: string }>({
    isOpen: false,
    id: null,
    name: '',
  });
  const { toast, showToast, closeToast } = useToast();

  const handleAddDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.code) {
      if (editingId) {
        setDepartments(departments.map(d =>
          d.id === editingId
            ? { ...d, name: formData.name, code: formData.code, division: formData.division, head: formData.head }
            : d
        ));
        alert('Department updated successfully!');
      } else {
        setDepartments([
          ...departments,
          {
            id: Date.now(),
            name: formData.name,
            code: formData.code,
            status: 'Active',
            division: formData.division,
            head: formData.head,
            employees: 0,
          },
        ]);
        alert('Department added successfully!');
      }
      setFormData({ name: '', code: '', division: '', head: '' });
      setEditingId(null);
      setShowForm(false);
    }
  };

  const handleEdit = (id: number) => {
    const dept = departments.find(d => d.id === id);
    if (dept) {
      setFormData({
        name: dept.name,
        code: dept.code,
        division: dept.division,
        head: dept.head,
      });
      setEditingId(id);
      setShowForm(true);
      showToast('Edit mode enabled', 'info');
    }
  };

  const handleDeleteClick = (id: number) => {
    const dept = departments.find(d => d.id === id);
    if (dept) {
      setDeleteModal({ isOpen: true, id, name: dept.name });
    }
  };

  const confirmDelete = () => {
    if (deleteModal.id) {
      setDepartments(departments.filter(d => d.id !== deleteModal.id));
      showToast(`${deleteModal.name} deleted successfully!`, 'success');
      setDeleteModal({ isOpen: false, id: null, name: '' });
    }
  };

  const handleCancel = () => {
    setFormData({ name: '', code: '', division: '', head: '' });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        title="Delete Department"
        message="Are you sure you want to delete this department? This action cannot be undone."
        itemName={deleteModal.name}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: null, name: '' })}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={closeToast}
        />
      )}

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
          <p className="text-gray-600 mt-1">Manage organizational departments and teams</p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setFormData({ name: '', code: '', division: '', head: '' });
            setShowForm(!showForm);
          }}
          className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Add Department
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <form onSubmit={handleAddDepartment} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Department Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter department name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Department Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="Enter department code"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Division</label>
                <select
                  value={formData.division}
                  onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select a division</option>
                  <option value="Sales Division">Sales Division</option>
                  <option value="Operations Division">Operations Division</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Department Head</label>
                <input
                  type="text"
                  value={formData.head}
                  onChange={(e) => setFormData({ ...formData, head: e.target.value })}
                  placeholder="Enter department head name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
              >
                Add Department
              </button>
              <button
                type="button"
                onClick={handleCancel}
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
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Department Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Division</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Head</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Employees</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {departments.map((dept) => (
              <tr key={dept.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{dept.name}</td>
                <td className="px-6 py-4 text-gray-600">{dept.code}</td>
                <td className="px-6 py-4 text-gray-600">{dept.division}</td>
                <td className="px-6 py-4 text-gray-600">{dept.head}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-green-100 text-green-800 font-semibold text-xs rounded-full">
                    {dept.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-600">{dept.employees}</td>
                <td className="px-6 py-4">
                  <ActionButtons
                    onEdit={() => handleEdit(dept.id)}
                    onDelete={() => handleDeleteClick(dept.id)}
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
