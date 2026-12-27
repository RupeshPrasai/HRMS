'use client';

import { PageLoader } from '@/components/PageLoader';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient, getErrorMessage } from '@/lib/api';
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
  parent_company_id?: string;
  industry?: string;
  country?: string;
  description?: string;
  legal_name?: string;
  abbreviation?: string;
  logo_url?: string;
  ownership?: string;
  org_size?: string;
  tax_id?: string;
  registration_number?: string;
  administrator?: string;
  org_head?: string;
  established_on?: string;
  website?: string;
  parent_company?: { name: string } | null;
  child_companies?: Company[];
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-sm text-gray-600">{label}</p>
      <p className="text-lg font-semibold text-gray-900 break-words">{value || '—'}</p>
    </div>
  );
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
  const [childCompanies, setChildCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [showDeptForm, setShowDeptForm] = useState(false);
  const [showChildCompanyForm, setShowChildCompanyForm] = useState(false);
  const [expandedChildren, setExpandedChildren] = useState<Set<string>>(new Set());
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

  const [childCompanyData, setChildCompanyData] = useState({
    name: '',
    code: '',
    description: '',
    industry: '',
    country: '',
    email: '',
    phone: '',
    address: '',
    city: '',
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

      // Fetch child companies (using the getChildren endpoint)
      try {
        const childRes = await apiClient.getChildCompanies(companyId);
        setChildCompanies(childRes.data || []);
      } catch (err) {
        // If endpoint doesn't exist yet, just set empty array
        console.log('Child companies endpoint not available yet');
        setChildCompanies([]);
      }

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

  const handleAddChildCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childCompanyData.name || !childCompanyData.code) {
      setError('Company name and code are required');
      return;
    }

    try {
      const response = await apiClient.createCompany(orgId, {
        ...childCompanyData,
        parent_company_id: companyId,
      });
      setChildCompanies([...childCompanies, response.data]);
      setChildCompanyData({
        name: '',
        code: '',
        description: '',
        industry: '',
        country: '',
        email: '',
        phone: '',
        address: '',
        city: '',
      });
      setShowChildCompanyForm(false);
      setError('');
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to create child company'));
      console.error(err);
    }
  };

  const toggleChildExpanded = (childId: string) => {
    const newExpanded = new Set(expandedChildren);
    if (newExpanded.has(childId)) {
      newExpanded.delete(childId);
    } else {
      newExpanded.add(childId);
    }
    setExpandedChildren(newExpanded);
  };

  const handleDeleteChildCompany = async (childId: string) => {
    if (!confirm('Are you sure you want to delete this child company?')) {
      return;
    }
    try {
      await apiClient.deleteCompany(childId);
      setChildCompanies(childCompanies.filter(c => c.id !== childId));
    } catch (err: any) {
      setError('Failed to delete child company');
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <PageLoader />
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg">Company not found</p>
          <Link href="/settings/organization/company?embedded=true" className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition mt-4 inline-block">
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
          <div className="flex items-center gap-4">
            {company.logo_url && (
              <img src={company.logo_url} alt="" className="w-16 h-16 rounded-lg object-contain bg-white border border-gray-200" />
            )}
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{company.name}</h1>
              <p className="text-gray-600 mt-1">Company Code: {company.code}</p>
            </div>
          </div>
          <Link href="/settings/organization/company?embedded=true" className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition">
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

        {/* Company Information */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8 space-y-8">
          <div className="border-b pb-6">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Company Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Info label="Company Name" value={company.name} />
              <Info label="Company Code" value={company.code} />
              <Info label="Abbreviation" value={company.abbreviation} />
              <Info label="Legal Company Name" value={company.legal_name} />
              <Info label="Parent Company" value={company.parent_company?.name} />
              <Info label="Ownership" value={company.ownership} />
              <Info label="Organization Size" value={company.org_size} />
              <Info label="Industry Type" value={company.industry} />
              <Info label="Currency" value={company.currency || 'USD'} />
              <Info label="Timezone" value={company.timezone || 'UTC'} />
            </div>
          </div>

          <div className="border-b pb-6">
            <h2 className="text-xl font-bold mb-4 text-gray-900">About Company</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Info label="VAT/PAN Number" value={company.tax_id} />
              <Info label="Registration Number" value={company.registration_number} />
              <Info label="Organization Head" value={company.org_head} />
              <Info label="Administrator" value={company.administrator} />
              <Info
                label="Established Date"
                value={company.established_on ? new Date(company.established_on).toLocaleDateString() : undefined}
              />
              <div className="md:col-span-2">
                <Info label="Description" value={company.description} />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold mb-4 text-gray-900">Contact Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Info label="Country" value={company.country} />
              <Info label="Phone Number" value={company.phone} />
              <Info label="Head Office Address" value={company.address} />
              <Info label="City" value={company.city} />
              <Info label="Email" value={company.email} />
              <Info label="Website" value={company.website} />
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

        {/* Child Companies Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Child Companies</h2>
            <button
              onClick={() => setShowChildCompanyForm(!showChildCompanyForm)}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 font-semibold"
            >
              {showChildCompanyForm ? 'Cancel' : '+ Add Child Company'}
            </button>
          </div>

          {/* Add Child Company Form */}
          {showChildCompanyForm && (
            <form onSubmit={handleAddChildCompany} className="bg-gray-50 p-6 rounded-lg mb-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    value={childCompanyData.name}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, name: e.target.value })}
                    placeholder="e.g., Siddharth Hotels Ltd"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Code *
                  </label>
                  <input
                    type="text"
                    value={childCompanyData.code}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, code: e.target.value })}
                    placeholder="e.g., SHL"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Industry
                  </label>
                  <input
                    type="text"
                    value={childCompanyData.industry}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, industry: e.target.value })}
                    placeholder="e.g., Hotels / Resorts"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Country
                  </label>
                  <input
                    type="text"
                    value={childCompanyData.country}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, country: e.target.value })}
                    placeholder="e.g., Nepal"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={childCompanyData.email}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, email: e.target.value })}
                    placeholder="info@example.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={childCompanyData.phone}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, phone: e.target.value })}
                    placeholder="+977 1 XXXXXXX"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Address
                  </label>
                  <textarea
                    value={childCompanyData.address}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, address: e.target.value })}
                    placeholder="Company address"
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    value={childCompanyData.city}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, city: e.target.value })}
                    placeholder="e.g., Kathmandu"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={childCompanyData.description}
                    onChange={(e) => setChildCompanyData({ ...childCompanyData, description: e.target.value })}
                    placeholder="Company description"
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 font-semibold"
                >
                  Add Child Company
                </button>
              </div>
            </form>
          )}

          {/* Child Companies List */}
          {childCompanies.length === 0 ? (
            <p className="text-gray-500 italic">No child companies yet</p>
          ) : (
            <div className="space-y-3">
              {childCompanies.map((child) => (
                <div
                  key={child.id}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <Link
                        href={`/hr/organization/${orgId}/company/${child.id}`}
                        className="text-lg font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        {child.name}
                      </Link>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                        <div>
                          <p className="text-gray-600">Code</p>
                          <p className="font-semibold text-gray-900">{child.code}</p>
                        </div>
                        {child.industry && (
                          <div>
                            <p className="text-gray-600">Industry</p>
                            <p className="font-semibold text-gray-900">{child.industry}</p>
                          </div>
                        )}
                        {child.country && (
                          <div>
                            <p className="text-gray-600">Country</p>
                            <p className="font-semibold text-gray-900">{child.country}</p>
                          </div>
                        )}
                        {child.city && (
                          <div>
                            <p className="text-gray-600">City</p>
                            <p className="font-semibold text-gray-900">{child.city}</p>
                          </div>
                        )}
                      </div>
                      {child.description && (
                        <p className="text-sm text-gray-600 mt-3">{child.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Link
                        href={`/hr/organization/${orgId}/company/${child.id}`}
                        className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-sm font-medium"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => handleDeleteChildCompany(child.id)}
                        className="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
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
