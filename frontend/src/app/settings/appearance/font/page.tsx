'use client';

import { useEffect, useState } from 'react';
import { FONTS } from '@/lib/fonts';
import { DEFAULT_FONT, applyFont, getStoredFont } from '@/lib/theme';

export default function FontStylePage() {
  const [font, setFont] = useState(DEFAULT_FONT);

  useEffect(() => setFont(getStoredFont()), []);

  const choose = (key: string) => {
    const next = FONTS[key] ? key : DEFAULT_FONT;
    setFont(next);
    applyFont(next);
  };

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Font Style</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">
        Choose the font used across the application. It is saved on this browser.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {Object.entries(FONTS).map(([key, f]) => (
          <button
            key={key}
            type="button"
            onClick={() => choose(key)}
            aria-pressed={font === key}
            data-font-sample={key}
            className={`rounded-xl border-2 p-3 text-left transition ${
              font === key ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <span className="block text-2xl text-gray-900">Aa 123</span>
            <span className="block mt-2 text-sm font-medium text-gray-800">{f.label}</span>
            <span className="block text-xs text-gray-500">{f.note}</span>
            {font === key && <span className="block text-xs text-indigo-700">Selected</span>}
          </button>
        ))}
      </div>

      <div className="mt-8 p-5 bg-white border border-gray-200 rounded-xl">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Preview</p>
        <h2 className="text-lg font-bold text-gray-900">Employee Directory</h2>
        <p className="text-sm text-gray-700 mt-1">The quick brown fox jumps over the lazy dog. 0123456789</p>
        <button type="button" className="mt-4 px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-full hover:bg-indigo-700">
          Save changes
        </button>
      </div>
    </div>
  );
}
