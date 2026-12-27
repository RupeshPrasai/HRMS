'use client';

import { useEffect, useRef, useState } from 'react';
import DatePicker from '@/components/DatePicker';

export const PROFILE_FIELDS = [
  'name', 'abbreviation', 'legal_name', 'email', 'phone', 'ownership', 'org_size', 'industry_type',
  'vat_pan_no', 'registration_no', 'org_head', 'administrator', 'established_on', 'description',
  'address', 'city', 'country', 'website', 'logo_url',
] as const;

export type ProfileForm = Record<(typeof PROFILE_FIELDS)[number], string>;

export const emptyProfileForm = (): ProfileForm =>
  Object.fromEntries(PROFILE_FIELDS.map((f) => [f, ''])) as ProfileForm;

const LOGO_SIZE = 300;
const MAX_LOGO_FILE_SIZE = 5 * 1024 * 1024;

const resizeLogo = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = LOGO_SIZE;
        canvas.height = LOGO_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, LOGO_SIZE, LOGO_SIZE);
        const scale = Math.min(LOGO_SIZE / img.width, LOGO_SIZE / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (LOGO_SIZE - w) / 2, (LOGO_SIZE - h) / 2, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });

const DEFAULT_OWNERSHIPS = ['Private', 'Public', 'Government', 'NGO'];
const CUSTOM_OWNERSHIPS_KEY = 'customOwnerships';

export const inputClass =
  'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none';
export const labelClass = 'block text-sm font-medium text-gray-700 mb-2';

interface Props {
  form: ProfileForm;
  onChange: (patch: Partial<ProfileForm>) => void;
  onError: (message: string) => void;
  showLegalName?: boolean;
  infoExtra?: React.ReactNode;
  ownershipOptions?: string[];
}

export function CompanyProfileFields({ form, onChange, onError, showLegalName, infoExtra, ownershipOptions = [] }: Props) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [customOwnerships, setCustomOwnerships] = useState<string[]>([]);
  const [addingOwnership, setAddingOwnership] = useState(false);
  const [newOwnership, setNewOwnership] = useState('');

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(CUSTOM_OWNERSHIPS_KEY) || '[]');
      if (Array.isArray(stored)) setCustomOwnerships(stored.filter((v) => typeof v === 'string'));
    } catch {
      setCustomOwnerships([]);
    }
  }, []);

  const allOwnerships = Array.from(
    new Map(
      [...DEFAULT_OWNERSHIPS, ...ownershipOptions, ...customOwnerships, form.ownership]
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => [v.toLowerCase(), v] as [string, string])
    ).values()
  );

  const addOwnership = () => {
    const value = newOwnership.trim();
    if (!value) return;

    const existing = allOwnerships.find((o) => o.toLowerCase() === value.toLowerCase());
    if (existing) {
      onChange({ ownership: existing });
    } else {
      const next = [...customOwnerships, value];
      setCustomOwnerships(next);
      localStorage.setItem(CUSTOM_OWNERSHIPS_KEY, JSON.stringify(next));
      onChange({ ownership: value });
    }
    setNewOwnership('');
    setAddingOwnership(false);
  };

  const set = (field: keyof ProfileForm) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => onChange({ [field]: e.target.value });

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_LOGO_FILE_SIZE) {
      onError('Logo must be smaller than 5 MB');
      return;
    }
    try {
      onChange({ logo_url: await resizeLogo(file) });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to process logo');
    }
  };

  return (
    <>
      <div className="border-b pb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Company Logo</h3>
        <div className="flex items-start gap-6">
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="relative group w-40 h-40 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 hover:border-indigo-400 hover:bg-gray-50 transition flex-shrink-0 overflow-hidden"
            title="Click to select a logo"
          >
            {form.logo_url ? (
              <img src={form.logo_url} alt="Company Logo" className="w-full h-full object-contain p-2" />
            ) : (
              <div className="text-center">
                <div className="text-4xl mb-2">📁</div>
                <span className="text-xs text-gray-400 block">Click to select logo</span>
              </div>
            )}
            {form.logo_url && (
              <span className="absolute inset-0 bg-black/50 text-white text-xs font-semibold flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                Click to change
              </span>
            )}
          </button>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            onChange={handleLogoFile}
            className="hidden"
          />
          <div className="flex-1 space-y-3">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs font-medium text-blue-900 mb-2">Logo specifications</p>
              <ul className="text-xs text-blue-800 space-y-1">
                <li>• Click the box to select an image (PNG, JPG, GIF, WebP)</li>
                <li>• Max file size: 5 MB</li>
                <li>• Resized automatically to 300 × 300 pixels</li>
              </ul>
            </div>
            {form.logo_url && (
              <button
                type="button"
                onClick={() => onChange({ logo_url: '' })}
                className="text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Remove logo
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="border-b pb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Company Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className={labelClass}>Company Name *</label>
            <input type="text" value={form.name} onChange={set('name')} className={inputClass} required />
          </div>
          {infoExtra}
          <div>
            <label className={labelClass}>Abbreviation</label>
            <input type="text" value={form.abbreviation} onChange={set('abbreviation')} maxLength={4} className={inputClass} />
          </div>
          {showLegalName && (
            <div>
              <label className={labelClass}>Legal Company Name</label>
              <input type="text" value={form.legal_name} onChange={set('legal_name')} className={inputClass} />
            </div>
          )}
          <div>
            <label className={labelClass}>Email *</label>
            <input type="email" value={form.email} onChange={set('email')} className={inputClass} required />
          </div>
          <div>
            <label className={labelClass}>Ownership</label>
            <div className="flex gap-2">
              <select value={form.ownership} onChange={set('ownership')} className={inputClass}>
                <option value="">Select ownership type</option>
                {allOwnerships.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setAddingOwnership(!addingOwnership)}
                className="shrink-0 w-11 rounded-lg bg-indigo-600 text-white text-xl font-semibold hover:bg-indigo-700 transition"
                title="Add new ownership type"
                aria-label="Add new ownership type"
              >
                +
              </button>
            </div>
            {addingOwnership && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newOwnership}
                  onChange={(e) => setNewOwnership(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addOwnership();
                    }
                  }}
                  placeholder="New ownership type"
                  className={inputClass}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={addOwnership}
                  className="shrink-0 px-4 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingOwnership(false);
                    setNewOwnership('');
                  }}
                  className="shrink-0 px-4 rounded-lg bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
          <div>
            <label className={labelClass}>Organization Size</label>
            <select value={form.org_size} onChange={set('org_size')} className={inputClass}>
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
            <label className={labelClass}>Industry Type</label>
            <input type="text" value={form.industry_type} onChange={set('industry_type')} className={inputClass} />
          </div>
        </div>
      </div>

      <div className="border-b pb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">About Company</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className={labelClass}>VAT/PAN Number</label>
            <input type="text" value={form.vat_pan_no} onChange={set('vat_pan_no')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Registration Number</label>
            <input type="text" value={form.registration_no} onChange={set('registration_no')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Organization Head</label>
            <input type="text" value={form.org_head} onChange={set('org_head')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Administrator</label>
            <input type="text" value={form.administrator} onChange={set('administrator')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Established Date</label>
            <DatePicker value={form.established_on} onChange={(v) => onChange({ established_on: v })} className={inputClass} />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Description</label>
            <textarea value={form.description} onChange={set('description')} rows={4} className={inputClass} />
          </div>
        </div>
      </div>

      <div className="border-b pb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className={labelClass}>Country</label>
            <input type="text" value={form.country} onChange={set('country')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Phone Number</label>
            <input type="tel" value={form.phone} onChange={set('phone')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Head Office Address</label>
            <input type="text" value={form.address} onChange={set('address')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>City</label>
            <input type="text" value={form.city} onChange={set('city')} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Website</label>
            <input type="url" value={form.website} onChange={set('website')} className={inputClass} />
          </div>
        </div>
      </div>
    </>
  );
}
