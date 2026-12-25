'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import Link from 'next/link';

interface Company {
  id: string;
  name: string;
  code: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  currency?: string;
  timezone?: string;
}

interface Branch {
  id: string;
  name: string;
  code: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
}

interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  manager?: {
    first_name: string;
    last_name: string;
  };
}

export default function CompanyDetailsPage() {
  const params = useParams();
  const orgId = params.orgId as string;
  const companyId = params.companyId as string;

  const [company, setCompany] = useState<Company | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [showDeptForm, setShowDeptForm] = useState(false);
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [branchData, setBranchData] = useState({
    name: '',
    code: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
  });

  const [deptData, setDeptData] = useState({
    name: '',
    code: '',
    description: '',
  });

  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    if (isHydrated && isAuthenticated) {
      fetchCompanyData();
    }
  }, [isHydrated, isAuthenticated, router, companyId]);

  const fetchCompanyData = async () => {
    try {
      setLoading(true);
      const companyRes = await apiClient.getCompany(companyId);
      setCompany(companyRes.data);

      const deptRes = await apiClient.getDepartments(companyId);
      setDepartments(deptRes.data);

      setError('');
    } catch (err: any) {
      setError('Failed to fetch company data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    // Note: We need to add branch creation endpoint
    // For now, we'll show a placeholder
    alert('Branch creation coming soon!');
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await apiClient.createDepartment({
        ...deptData,
        company_id: companyId,
      });
      setDepartments([...departments, response.data]);
      setDeptData({ name: '', code: '', description: '' });
      setShowDeptForm(false);
    } catch (err: any) {
      setError('Failed to create department');
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading company details...</p>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg">Company not found</p>
          <Link href="/hr/organization" className="text-indigo-600 mt-4 inline-block hover:text-indigo-700">
            ← Back to Organizations
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{company.name}</h1>
            <p className="text-gray-600 mt-1">Company Code: {company.code}</p>
          </div>
          <Link href="/hr/organization" className="text-indigo-600 hover:text-indigo-700">
            ← Back to Organizations
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Company Info */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-bold mb-6 text-gray-900">Company Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600">Email</p>
              <p className="text-lg font-semibold text-gray-900">{company.email || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Phone</p>
              <p className="text-lg font-semibold text-gray-900">{company.phone || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Address</p>
              <p className="text-lg font-semibold text-gray-900">{company.address || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">City</p>
              <p className="text-lg font-semibold text-gray-900">{company.city || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Currency</p>
              <p className="text-lg font-semibold text-gray-900">{company.currency || 'USD'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Timezone</p>
              <p className="text-lg font-semibold text-gray-900">{company.timezone || 'UTC'}</p>
            </div>
          </div>
        </div>

        {/* Departments Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
            <button
              onClick={() => setShowDeptForm(!showDeptForm)}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 font-semibold"
            >
              {showDeptForm ? 'Cancel' : '+ Add Department'}
            </button>
          </div>

          {/* Add Department Form */}
          {showDeptForm && (
            <form onSubmit={handleAddDepartment} className="bg-gray-50 p-6 rounded-lg mb-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department Name *
                  </label>
                  <input
                    type="text"
                    value={deptData.name}
                    onChange={(e) => setDeptData({ ...deptData, name: e.target.value })}
                    placeholder="e.g., Engineering"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department Code *
                  </label>
                  <input
                    type="text"
                    value={deptData.code}
                    onChange={(e) => setDeptData({ ...deptData, code: e.target.value })}
                    placeholder="e.g., ENG"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={deptData.description}
                    onChange={(e) => setDeptData({ ...deptData, description: e.target.value })}
                    placeholder="Department description"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 font-semibold"
                >
                  Add Department
                </button>
              </div>
            </form>
          )}

          {/* Departments List */}
          {departments.length === 0 ? (
            <p className="text-gray-500 italic">No departments yet</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {departments.map((dept) => (
                <Link
                  key={dept.id}
                  href={`/hr/organization/${orgId}/company/${companyId}/department/${dept.id}`}
                >
                  <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200 cursor-pointer hover:shadow-md transition">
                    <h3 className="font-semibold text-gray-900">{dept.name}</h3>
                    <p className="text-sm text-gray-600">Code: {dept.code}</p>
                    {dept.description && (
                      <p className="text-sm text-gray-600 mt-2">{dept.description}</p>
                    )}
                    {dept.manager && (
                      <p className="text-sm text-indigo-600 mt-2 font-semibold">
                        Manager: {dept.manager.first_name} {dept.manager.last_name}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Coming Soon: Branches */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Branches</h2>
            <button
              onClick={() => setShowBranchForm(!showBranchForm)}
              disabled
              className="bg-gray-400 text-white px-4 py-2 rounded-lg cursor-not-allowed"
            >
              Coming Soon
            </button>
          </div>
          <p className="text-gray-500 italic">Branch management coming soon</p>
        </div>
      </main>
    </div>
  );
}
