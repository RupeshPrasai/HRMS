'use client';

import { useState, useRef } from 'react';
import ActionButtons from '@/components/ActionButtons';
import { ToastContainer, useToast } from '@/components/Toast';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';

interface CompanyFormData {
  id: number | null;
  name: string;
  code: string;
  abbreviation: string;
  legalName: string;
  status: string;
  employees: number;
  ownership: string;
  organizationSize: string;
  industryType: string;
  parentCompany: string;
  registrationNumber: string;
  vatPanNo: string;
  administrator: string;
  establishedDate: string;
  description: string;
  country: string;
  headOfficeAddress: string;
  website: string;
  phoneNumber: string;
  email: string;
  logo?: string;
}

const initialFormData: Omit<CompanyFormData, 'id'> = {
  name: '',
  code: '',
  abbreviation: '',
  legalName: '',
  status: 'Active',
  employees: 0,
  ownership: '',
  organizationSize: '',
  industryType: '',
  parentCompany: '',
  registrationNumber: '',
  vatPanNo: '',
  administrator: '',
  establishedDate: '',
  description: '',
  country: '',
  headOfficeAddress: '',
  website: '',
  phoneNumber: '',
  email: '',
};

export default function CompanySettingsPage() {
  const { toasts, addToast, removeToast } = useToast();
  const { isOpen, options, confirm, handleConfirm: onDialogConfirm, handleCancel: onDialogCancel } = useConfirmDialog();
  const [companies, setCompanies] = useState<CompanyFormData[]>([
    {
      id: 1,
      name: 'Siddharttha Business Group',
      code: 'SBGH',
      abbreviation: 'SBGH',
      legalName: 'Siddharttha Business Group',
      status: 'Active',
      employees: 750,
      ownership: 'Private',
      organizationSize: '500 - 1000 employees',
      industryType: 'Hotels / Resorts / Restaurant',
      parentCompany: '',
      registrationNumber: '',
      vatPanNo: '',
      administrator: 'Chairperson',
      establishedDate: '1998-02-05',
      description: 'With years of experience in the hospitality sector, Siddharttha Business Group of Hospitality (SBGH) stands as one of Nepal\'s rapidly expanding chains in this industry.',
      country: 'Nepal',
      headOfficeAddress: 'Tirkune, Kathmandu, Nepal',
      website: '',
      phoneNumber: '+977 1 5959227',
      email: 'info@siddhabusiness.com',
    },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<Omit<CompanyFormData, 'id'>>(initialFormData);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const LOGO_SIZE = 300; // Perfect size: 300x300 pixels
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const handleLogoClick = () => {
    fileInputRef.current?.click();
  };

  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = LOGO_SIZE;
          canvas.height = LOGO_SIZE;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }

          // Fill canvas with white background
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, LOGO_SIZE, LOGO_SIZE);

          // Calculate dimensions to maintain aspect ratio
          const scale = Math.min(LOGO_SIZE / img.width, LOGO_SIZE / img.height);
          const x = (LOGO_SIZE - img.width * scale) / 2;
          const y = (LOGO_SIZE - img.height * scale) / 2;

          // Draw image centered
          ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

          resolve(canvas.toDataURL('image/png'));
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = event.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        addToast(`File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit. Please select a smaller file.`, 'error');
        return;
      }

      try {
        const resizedImage = await resizeImage(file);
        setFormData({ ...formData, logo: resizedImage });
        addToast(`Logo resized to perfect size (${LOGO_SIZE}x${LOGO_SIZE}px) and uploaded successfully!`, 'success');
      } catch (error) {
        addToast(`Error processing image: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');
      }
    }
  };

  const handleAddCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.code) {
      if (editingId) {
        setCompanies(companies.map(c =>
          c.id === editingId
            ? { ...c, ...formData, id: editingId }
            : c
        ));
        addToast('Company updated successfully!', 'success');
      } else {
        setCompanies([
          ...companies,
          {
            ...formData,
            id: Date.now(),
          } as CompanyFormData,
        ]);
        addToast('Company added successfully!', 'success');
      }
      setFormData(initialFormData);
      setEditingId(null);
      setShowForm(false);
    }
  };

  const handleEdit = (id: number) => {
    const company = companies.find(c => c.id === id);
    if (company) {
      const { id: _, ...companyData } = company;
      setFormData(companyData as Omit<CompanyFormData, 'id'>);
      setEditingId(id);
      setShowForm(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDelete = (id: number) => {
    const company = companies.find(c => c.id === id);
    if (company) {
      confirm(
        {
          title: 'Delete Company',
          message: `Are you sure you want to delete "${company.name}"? This action cannot be undone.`,
          confirmText: 'Delete',
          cancelText: 'Cancel',
          isDangerous: true,
        },
        () => {
          setCompanies(companies.filter(c => c.id !== id));
          addToast(`Company "${company.name}" deleted successfully!`, 'success');
        }
      );
    }
  };

  const handleCancel = () => {
    setFormData(initialFormData);
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Company Settings</h2>
          <p className="text-gray-600 mt-1">Manage your organization's companies</p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setFormData({ name: '', code: '' });
            setShowForm(!showForm);
          }}
          className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Add Company
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm p-8">
          <form onSubmit={handleAddCompany} className="space-y-8">
            {/* Company Logo Section */}
            <div className="border-b pb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Company Logo</h3>
              <div className="flex items-start gap-6">
                <div
                  onClick={handleLogoClick}
                  className="w-40 h-40 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 cursor-pointer hover:bg-gray-50 hover:border-indigo-400 transition flex-shrink-0"
                >
                  {formData.logo ? (
                    <img src={formData.logo} alt="Company Logo" className="w-full h-full object-contain p-2" />
                  ) : (
                    <div className="text-center">
                      <div className="text-4xl mb-2">📁</div>
                      <span className="text-xs text-gray-400 block">Click to upload</span>
                      <span className="text-xs text-gray-400 block">or drag & drop</span>
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Upload Logo</label>
                      <input
                        type="text"
                        value={formData.logo || ''}
                        onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                        placeholder="Or enter logo URL"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-xs font-medium text-blue-900 mb-2">✓ Logo Specifications:</p>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li>• Perfect size: <strong>300 × 300 pixels</strong></li>
                        <li>• Max file size: <strong>5 MB</strong></li>
                        <li>• Supported: PNG, JPG, GIF, SVG</li>
                        <li>• Images will be automatically resized if needed</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Section */}
            <div className="border-b pb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Company Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Company Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter company name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Code *</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="Enter company code"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Abbreviation</label>
                  <input
                    type="text"
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    placeholder="Enter abbreviation"
                    maxLength={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Legal Company Name</label>
                  <input
                    type="text"
                    value={formData.legalName}
                    onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                    placeholder="Enter legal company name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ownership</label>
                  <select
                    value={formData.ownership}
                    onChange={(e) => setFormData({ ...formData, ownership: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select ownership type</option>
                    <option value="Private">Private</option>
                    <option value="Public">Public</option>
                    <option value="Government">Government</option>
                    <option value="Non-Profit">Non-Profit</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Organization Size</label>
                  <select
                    value={formData.organizationSize}
                    onChange={(e) => setFormData({ ...formData, organizationSize: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select organization size</option>
                    <option value="1 - 50 employees">1 - 50 employees</option>
                    <option value="51 - 100 employees">51 - 100 employees</option>
                    <option value="101 - 500 employees">101 - 500 employees</option>
                    <option value="500 - 1000 employees">500 - 1000 employees</option>
                    <option value="1000+ employees">1000+ employees</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Industry Type</label>
                  <select
                    value={formData.industryType}
                    onChange={(e) => setFormData({ ...formData, industryType: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select industry type</option>
                    <option value="Hospitality">Hotels / Resorts / Restaurant</option>
                    <option value="Technology">Technology</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Finance">Finance</option>
                    <option value="Manufacturing">Manufacturing</option>
                    <option value="Retail">Retail</option>
                    <option value="Education">Education</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Parent Company</label>
                  <input
                    type="text"
                    value={formData.parentCompany}
                    onChange={(e) => setFormData({ ...formData, parentCompany: e.target.value })}
                    placeholder="Enter parent company name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Number of Employees</label>
                  <input
                    type="number"
                    value={formData.employees}
                    onChange={(e) => setFormData({ ...formData, employees: parseInt(e.target.value) || 0 })}
                    placeholder="Enter number of employees"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* About Section */}
            <div className="border-b pb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">About Company</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">VAT/PAN Number</label>
                  <input
                    type="text"
                    value={formData.vatPanNo}
                    onChange={(e) => setFormData({ ...formData, vatPanNo: e.target.value })}
                    placeholder="Enter VAT/PAN number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Registration Number</label>
                  <input
                    type="text"
                    value={formData.registrationNumber}
                    onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                    placeholder="Enter registration number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Administrator</label>
                  <input
                    type="text"
                    value={formData.administrator}
                    onChange={(e) => setFormData({ ...formData, administrator: e.target.value })}
                    placeholder="Enter administrator name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Established Date</label>
                  <input
                    type="date"
                    value={formData.establishedDate}
                    onChange={(e) => setFormData({ ...formData, establishedDate: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter company description"
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Contact Section */}
            <div className="border-b pb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    placeholder="Enter country"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="Enter phone number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Head Office Address</label>
                  <textarea
                    value={formData.headOfficeAddress}
                    onChange={(e) => setFormData({ ...formData, headOfficeAddress: e.target.value })}
                    placeholder="Enter head office address"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Enter email address"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="Enter website URL"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex gap-3">
              <button
                type="submit"
                className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition"
              >
                {editingId ? 'Update Company' : 'Add Company'}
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
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Company Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Legal Name</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Industry</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Employees</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {companies.map((company) => (
              <tr key={company.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 font-medium text-gray-900">{company.name}</td>
                <td className="px-6 py-4 text-gray-600">{company.code}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{company.legalName || '-'}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{company.industryType || '-'}</td>
                <td className="px-6 py-4 text-gray-600">{company.employees}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 font-semibold text-xs rounded-full ${
                    company.status === 'Active'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {company.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <ActionButtons
                    onEdit={() => handleEdit(company.id as number)}
                    onDelete={() => handleDelete(company.id as number)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
      <ConfirmDialog
        isOpen={isOpen}
        options={options}
        onConfirm={onDialogConfirm}
        onCancel={onDialogCancel}
      />
    </div>
  );
}
