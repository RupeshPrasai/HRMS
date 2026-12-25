'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import Link from 'next/link';

export default function BusinessUnitsPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', code: '', description: '', company_id: '', business_unit_head_id: '', effective_start_date: '', effective_end_date: '' });

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchUnits();
    }
  }, [isAuthenticated]);

  const fetchUnits = async () => {
    try {
      setLoading(true);
      const response = await apiClient.client.get('/business-units');
      setUnits(response.data);
    } catch (error) {
      console.error('Failed to fetch business units:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.client.post('/business-units', formData);
      fetchUnits();
      setShowForm(false);
      setFormData({ name: '', code: '', description: '', company_id: '', business_unit_head_id: '', effective_start_date: '', effective_end_date: '' });
    } catch (error) {
      console.error('Failed to create business unit:', error);
    }
  };

  if (!isHydrated || !isAuthenticated) {
    return <div className="text-center pt-20">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Business Units</h1>
              <p className="text-gray-600 mt-1">Manage operating divisions and business groupings</p>
            </div>
            <div className="flex gap-3">
              <Link href="/hr/organization-management">
                <button className="text-gray-600 hover:text-gray-900">← Back</button>
              </Link>
              <button
                onClick={() => setShowForm(!showForm)}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
              >
                + New Business Unit
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-12">
        {/* Create Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Create Business Unit</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Company ID *</label><input type="text" value={formData.company_id} onChange={(e) => setFormData({ ...formData, company_id: e.target.value })} placeholder="Company ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Code *</label><input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} placeholder="BU-TECH" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Name *</label><input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Technology Division" className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Business unit description" className="w-full px-4 py-2 border border-gray-300 rounded-lg" rows={2} />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Business Unit Head</label><input type="text" value={formData.business_unit_head_id} onChange={(e) => setFormData({ ...formData, business_unit_head_id: e.target.value })} placeholder="Head ID" className="w-full px-4 py-2 border border-gray-300 rounded-lg" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Effective Start Date *</label><input type="date" value={formData.effective_start_date} onChange={(e) => setFormData({ ...formData, effective_start_date: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" required /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Effective End Date</label><input type="date" value={formData.effective_end_date} onChange={(e) => setFormData({ ...formData, effective_end_date: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg" /></div>
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : units.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-600">No business units found</p>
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
                {units.map((unit: any) => (
                  <tr key={unit.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm text-gray-900">{unit.name}</td>
                    <td className="px-6 py-3 text-sm text-gray-600">{unit.code}</td>
                    <td className="px-6 py-3 text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        unit.status === 'ACTIVE' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'
                      }`}>
                        {unit.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-sm">
                      <button className="text-indigo-600 hover:text-indigo-700 font-semibold">Edit</button>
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
