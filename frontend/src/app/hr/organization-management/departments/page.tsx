'use client';

import { PageLoader } from '@/components/PageLoader';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import DatePicker from '@/components/DatePicker';

export default function DepartmentsPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    company_id: '',
    business_unit_id: '',
    division_id: '',
    parent_department_id: '',
    department_head_id: '',
    default_location_id: '',
    cost_center_id: '',
    effective_start_date: '',
    effective_end_date: '',
  });

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDepartments();
    }
  }, [isAuthenticated]);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const response = await apiClient.client.get('/departments');
      setDepartments(response.data);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiClient.client.patch(`/departments/${editingId}`, formData);
      } else {
        await apiClient.client.post('/departments', formData);
      }
      fetchDepartments();
      resetForm();
    } catch (error) {
      console.error('Failed to save department:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this department?')) {
      try {
        await apiClient.client.delete(`/departments/${id}`);
        fetchDepartments();
      } catch (error) {
        console.error('Failed to delete department:', error);
      }
    }
  };

  const handleEdit = (dept: any) => {
    setFormData({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
      company_id: dept.company_id,
      division_id: dept.division_id || '',
      parent_department_id: dept.parent_department_id,
    });
    setEditingId(dept.id);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      description: '',
      company_id: '',
      division_id: '',
      parent_department_id: null,
    });
    setEditingId(null);
    setShowForm(false);
  };

  if (!isHydrated || !isAuthenticated) {
    return <PageLoader />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Departments</h1>
              <p className="text-gray-600 mt-1 font-medium">Create, read, update and delete departments</p>
            </div>
            <div className="flex gap-3">
              <Link href="/hr/organization-management">
                <button className="text-teal-600 hover:text-teal-700 font-semibold">← Back</button>
              </Link>
              <button
                onClick={() => setShowForm(!showForm)}
                className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold"
              >
                + New Department
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-8 py-12">
        {showForm && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-bold mb-4">{editingId ? 'Edit' : 'Create'} Department</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Required Fields */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company ID *</label>
                  <input type="text" value={formData.company_id} onChange={(e) => setFormData({ ...formData, company_id: e.target.value })} placeholder="Company ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} placeholder="DEPT-HR-001" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Department Name" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                </div>
              </div>

              {/* Organization Structure */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Business Unit</label>
                  <input type="text" value={formData.business_unit_id} onChange={(e) => setFormData({ ...formData, business_unit_id: e.target.value })} placeholder="Business Unit ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Division</label>
                  <input type="text" value={formData.division_id} onChange={(e) => setFormData({ ...formData, division_id: e.target.value })} placeholder="Division ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Parent Department</label>
                  <input type="text" value={formData.parent_department_id} onChange={(e) => setFormData({ ...formData, parent_department_id: e.target.value })} placeholder="Parent Department ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
              </div>

              {/* Management & Location */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Department Head</label>
                  <input type="text" value={formData.department_head_id} onChange={(e) => setFormData({ ...formData, department_head_id: e.target.value })} placeholder="Employee ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Default Location</label>
                  <input type="text" value={formData.default_location_id} onChange={(e) => setFormData({ ...formData, default_location_id: e.target.value })} placeholder="Location ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cost Center</label>
                  <input type="text" value={formData.cost_center_id} onChange={(e) => setFormData({ ...formData, cost_center_id: e.target.value })} placeholder="Cost Center ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
              </div>

              {/* Effective Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective Start Date *</label>
                  <DatePicker value={formData.effective_start_date} onChange={(v) => setFormData({ ...formData, effective_start_date: v })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Effective End Date</label>
                  <DatePicker value={formData.effective_end_date} onChange={(v) => setFormData({ ...formData, effective_end_date: v })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Department purpose and responsibilities" className="w-full px-4 py-2 border border-gray-300 rounded-lg" rows={3} />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700">
                  {editingId ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
          </div>
        ) : departments.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600">No departments found</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {departments.map((dept: any) => (
                  <tr key={dept.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm text-gray-900 font-medium">{dept.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{dept.code}</td>
                    <td className="px-6 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        dept.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'
                      }`}>
                        {dept.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-sm space-x-3">
                      <button onClick={() => handleEdit(dept)} className="text-teal-600 hover:text-teal-700 font-semibold">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(dept.id)} className="text-red-600 hover:text-red-700 font-semibold">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
