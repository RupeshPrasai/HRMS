'use client';

import { useEffect, useState } from 'react';
import { FIELD_STYLES, DEFAULT_FIELD, applyField, getStoredField } from '@/lib/theme';

/** How each option looks on its card (drawn with a div, so the live style does not affect it). */
const SAMPLES: Record<string, React.CSSProperties> = {
  default: { borderRadius: 8 },
  rounded: { borderRadius: 8 },
  curved: { borderRadius: 14 },
  pill: { borderRadius: 999 },
  square: { borderRadius: 0 },
  filled: { borderRadius: 10, background: '#eef1f6', borderColor: 'transparent' },
  underline: { borderRadius: 0, borderWidth: '0 0 2px 0' },
};

const inputClass = 'w-full px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400';

export default function TextBoxStylePage() {
  const [style, setStyle] = useState(DEFAULT_FIELD);

  useEffect(() => setStyle(getStoredField()), []);

  const choose = (key: string) => {
    setStyle(key);
    applyField(key);
  };

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Text Box Style</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">
        Choose the shape of text boxes and dropdowns across the application. It is saved on this browser.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(FIELD_STYLES).map(([key, f]) => (
          <button
            key={key}
            onClick={() => choose(key)}
            className={`rounded-xl border-2 p-3 text-left transition ${
              style === key ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <div className="h-9 px-3 flex items-center border border-gray-400 bg-white text-xs text-gray-400" style={SAMPLES[key]}>
              Text
            </div>
            <span className="block mt-2 text-sm font-medium text-gray-800">{f.label}</span>
            <span className="block text-xs text-gray-500">{f.note}</span>
            {style === key && <span className="block text-xs text-indigo-700">Selected</span>}
          </button>
        ))}
      </div>

      <div className="mt-8 p-5 bg-white border border-gray-200 rounded-xl space-y-4">
        <p className="text-xs font-semibold text-gray-500 uppercase">Preview</p>
        <label className="block text-sm text-gray-700">
          Employee ID
          <input type="text" className={`${inputClass} mt-1`} placeholder="Type here" />
        </label>
        <label className="block text-sm text-gray-700">
          Gender
          <select className={`${inputClass} mt-1`} defaultValue="">
            <option value="">Select</option>
            <option>Female</option>
            <option>Male</option>
            <option>Other</option>
            <option>Prefer not to say</option>
          </select>
        </label>
        <label className="block text-sm text-gray-700">
          Notes
          <textarea className={`${inputClass} mt-1`} rows={3} placeholder="Type here" />
        </label>
      </div>
    </div>
  );
}
