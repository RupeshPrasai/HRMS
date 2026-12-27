'use client';

import { PageLoader } from '@/components/PageLoader';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { apiClient } from '@/lib/api';
import Link from 'next/link';
import DatePicker from '@/components/DatePicker';

interface Organization {
  id: string;
  name: string;
  abbreviation?: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  country?: string;
  website?: string;
  ownership?: string;
  org_size?: string;
  industry_type?: string;
  parent_company?: string;
  vat_pan_no?: string;
  registration_no?: string;
  org_head?: string;
  administrator?: string;
  established_on?: string;
  description?: string;
  header_logo_url?: string;
  logo_url?: string;
  companies?: Company[];
}

interface Company {
  id: string;
  name: string;
  code: string;
  email?: string;
  phone?: string;
}

export default function OrganizationPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  const [formData, setFormData] = useState({
    name: '',
    abbreviation: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postal_code: '',
    website: '',
    ownership: '',
    org_size: '',
    industry_type: '',
    parent_company: '',
    vat_pan_no: '',
    registration_no: '',
    org_head: '',
    administrator: '',
    established_on: '',
    description: '',
  });

  const [headerLogoFile, setHeaderLogoFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [headerLogoPreview, setHeaderLogoPreview] = useState<string>('');
  const [logoPreview, setLogoPreview] = useState<string>('');

  const [companyFormData, setCompanyFormData] = useState({
    name: '',
    code: '',
    email: '',
    phone: '',
    address: '',
    city: '',
  });

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    if (isHydrated && isAuthenticated) {
      fetchOrganizations();
    }
  }, [isHydrated, isAuthenticated, router]);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getOrganizations();
      setOrganizations(response.data);
      setError('');
    } catch (err: any) {
      setError('Failed to fetch organizations');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleHeaderLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setHeaderLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setHeaderLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await apiClient.createOrganization(formData);
      setOrganizations([...organizations, response.data]);
      setFormData({
        name: '',
        abbreviation: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        country: '',
        postal_code: '',
        website: '',
        ownership: '',
        org_size: '',
        industry_type: '',
        parent_company: '',
        vat_pan_no: '',
        registration_no: '',
        org_head: '',
        administrator: '',
        established_on: '',
        description: '',
      });
      setHeaderLogoFile(null);
      setLogoFile(null);
      setHeaderLogoPreview('');
      setLogoPreview('');
      setShowCreateForm(false);
      setError('');
    } catch (err: any) {
      setError('Failed to create organization');
      console.error(err);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrg) return;

    try {
      const response = await apiClient.createCompany(selectedOrg.id, companyFormData);
      setOrganizations(
        organizations.map((org) =>
          org.id === selectedOrg.id
            ? { ...org, companies: [...(org.companies || []), response.data] }
            : org
        )
      );
      setCompanyFormData({
        name: '',
        code: '',
        email: '',
        phone: '',
        address: '',
        city: '',
      });
      setShowCompanyForm(false);
      setError('');
    } catch (err: any) {
      setError('Failed to create company');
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Organization Management</h1>
            <p className="text-gray-600 mt-1">Manage organizations, companies, and branches</p>
          </div>
          <Link href="/dashboard" className="text-indigo-600 hover:text-indigo-700">
            ← Back to Dashboard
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

        {/* Create Organization Button */}
        <div className="mb-8">
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 font-semibold"
          >
            {showCreateForm ? 'Cancel' : '+ Create Organization'}
          </button>
        </div>

        {/* Create Organization Form */}
        {showCreateForm && (
          <div className="bg-white rounded-lg shadow-md p-8 mb-8 max-w-4xl">
            <h2 className="text-2xl font-bold mb-8 text-gray-900">Create New Organization</h2>
            <form onSubmit={handleCreateOrganization} className="space-y-8">
              {/* Company Logo Section */}
              <div className="border-b pb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Company Logo</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Header Logo */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Header Logo</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      {headerLogoPreview ? (
                        <div className="mb-4">
                          <img src={headerLogoPreview} alt="Header Logo Preview" className="h-20 mx-auto" />
                        </div>
                      ) : (
                        <div className="text-gray-400 mb-4">📷</div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleHeaderLogoChange}
                        className="hidden"
                        id="headerLogo"
                      />
                      <label htmlFor="headerLogo" className="cursor-pointer">
                        <span className="text-indigo-600 hover:text-indigo-700 font-medium text-sm">
                          {headerLogoPreview ? 'Change header logo' : 'Upload header logo'}
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Logo */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Logo</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      {logoPreview ? (
                        <div className="mb-4">
                          <img src={logoPreview} alt="Logo Preview" className="h-20 mx-auto" />
                        </div>
                      ) : (
                        <div className="text-gray-400 mb-4">📷</div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoChange}
                        className="hidden"
                        id="logo"
                      />
                      <label htmlFor="logo" className="cursor-pointer">
                        <span className="text-indigo-600 hover:text-indigo-700 font-medium text-sm">
                          {logoPreview ? 'Change logo' : 'Upload logo'}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Info Section */}
              <div className="border-b pb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Info</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="e.g., Acme Corporation"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Abbreviation</label>
                    <input
                      type="text"
                      name="abbreviation"
                      value={formData.abbreviation}
                      onChange={handleInputChange}
                      placeholder="e.g., AC"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="info@company.com"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="+1-555-0100"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Ownership</label>
                    <select
                      name="ownership"
                      value={formData.ownership}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="">Select ownership type</option>
                      <option value="Private">Private</option>
                      <option value="Public">Public</option>
                      <option value="Government">Government</option>
                      <option value="NGO">NGO</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Organization Size</label>
                    <select
                      name="org_size"
                      value={formData.org_size}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="">Select size</option>
                      <option value="1-10">1-10 employees</option>
                      <option value="10-50">10-50 employees</option>
                      <option value="50-100">50-100 employees</option>
                      <option value="100-500">100-500 employees</option>
                      <option value="500-1000">500-1000 employees</option>
                      <option value="1000+">1000+ employees</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Industry Type</label>
                    <input
                      type="text"
                      name="industry_type"
                      value={formData.industry_type}
                      onChange={handleInputChange}
                      placeholder="e.g., Technology"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Parent Company</label>
                    <input
                      type="text"
                      name="parent_company"
                      value={formData.parent_company}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* About Section */}
              <div className="border-b pb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">About</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">VAT/PAN No.</label>
                    <input
                      type="text"
                      name="vat_pan_no"
                      value={formData.vat_pan_no}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Registration Number</label>
                    <input
                      type="text"
                      name="registration_no"
                      value={formData.registration_no}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Organization Head</label>
                    <input
                      type="text"
                      name="org_head"
                      value={formData.org_head}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Administrator</label>
                    <input
                      type="text"
                      name="administrator"
                      value={formData.administrator}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Established On</label>
                    <DatePicker
                      name="established_on"
                      value={formData.established_on}
                      onChange={(v) => setFormData((prev) => ({ ...prev, established_on: v }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Organization description..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              {/* Contact Section */}
              <div className="pb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Contact</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="123 Business Ave"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="New York"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">State/Province</label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      placeholder="NY"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                    <input
                      type="text"
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      placeholder="USA"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code</label>
                    <input
                      type="text"
                      name="postal_code"
                      value={formData.postal_code}
                      onChange={handleInputChange}
                      placeholder="10001"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
                    <input
                      type="url"
                      name="website"
                      value={formData.website}
                      onChange={handleInputChange}
                      placeholder="https://company.com"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-6 border-t">
                <button
                  type="submit"
                  className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 font-semibold"
                >
                  Create Organization
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400 font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Organizations List */}
        {organizations.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-600 text-lg mb-4">No organizations found</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700"
            >
              Create Your First Organization
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {organizations.map((org) => (
              <div key={org.id} className="bg-white rounded-lg shadow-md p-6">
                {/* Organization Header */}
                <div className="flex justify-between items-start mb-6 pb-6 border-b">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{org.name}</h2>
                    <p className="text-gray-600 mt-1">📧 {org.email}</p>
                    {org.phone && <p className="text-gray-600">📞 {org.phone}</p>}
                    {org.address && (
                      <p className="text-gray-600">
                        📍 {org.address}, {org.city}, {org.country}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Link href="/settings/organization/company">
                      <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 font-semibold">
                        ✎ Edit
                      </button>
                    </Link>
                    <button
                      onClick={() => {
                        setSelectedOrg(org);
                        setShowCompanyForm(true);
                      }}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 font-semibold"
                    >
                      + Add Company
                    </button>
                  </div>
                </div>

                {/* Companies */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Companies</h3>
                  {org.companies && org.companies.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {org.companies.map((company) => (
                        <div
                          key={company.id}
                          className="bg-blue-50 p-4 rounded-lg border border-blue-200"
                        >
                          <h4 className="font-semibold text-gray-900">{company.name}</h4>
                          <p className="text-sm text-gray-600">Code: {company.code}</p>
                          {company.email && (
                            <p className="text-sm text-gray-600">📧 {company.email}</p>
                          )}
                          {company.phone && (
                            <p className="text-sm text-gray-600">📞 {company.phone}</p>
                          )}
                          <Link
                            href={`/hr/organization/${org.id}/company/${company.id}`}
                            className="text-indigo-600 text-sm font-semibold mt-2 inline-block hover:text-indigo-700"
                          >
                            View Details →
                          </Link>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic">No companies yet</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Company Modal */}
        {showCompanyForm && selectedOrg && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-8">
              <h2 className="text-2xl font-bold mb-6 text-gray-900">
                Add Company to {selectedOrg.name}
              </h2>

              <form onSubmit={handleCreateCompany} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    value={companyFormData.name}
                    onChange={(e) =>
                      setCompanyFormData({ ...companyFormData, name: e.target.value })
                    }
                    placeholder="e.g., Tech Solutions Inc"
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
                    value={companyFormData.code}
                    onChange={(e) =>
                      setCompanyFormData({ ...companyFormData, code: e.target.value })
                    }
                    placeholder="e.g., TSI"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={companyFormData.email}
                    onChange={(e) =>
                      setCompanyFormData({ ...companyFormData, email: e.target.value })
                    }
                    placeholder="info@company.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={companyFormData.phone}
                    onChange={(e) =>
                      setCompanyFormData({ ...companyFormData, phone: e.target.value })
                    }
                    placeholder="+1-555-0100"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="submit"
                    className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold"
                  >
                    Add Company
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCompanyForm(false);
                      setSelectedOrg(null);
                      setCompanyFormData({
                        name: '',
                        code: '',
                        email: '',
                        phone: '',
                        address: '',
                        city: '',
                      });
                    }}
                    className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400 font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
