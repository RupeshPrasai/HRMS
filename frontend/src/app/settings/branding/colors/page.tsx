'use client';

import { useState } from 'react';

export default function ThemeColorsPage() {
  const [colors, setColors] = useState({
    primary: '#3B82F6',
    secondary: '#10B981',
    accent: '#F59E0B',
    background: '#FFFFFF',
    text: '#1F2937',
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Theme Colors</h2>
        <p className="text-gray-600">Customize the application color scheme and branding</p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.entries(colors).map(([key, value]) => (
            <div key={key}>
              <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                {key} Color
              </label>
              <div className="flex gap-3">
                <div className="relative w-20 h-20 rounded-lg border-2 border-gray-300 overflow-hidden">
                  <input
                    type="color"
                    value={value}
                    onChange={(e) => setColors({ ...colors, [key]: e.target.value })}
                    className="absolute inset-0 cursor-pointer"
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => setColors({ ...colors, [key]: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex gap-3">
          <button className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
            Save Changes
          </button>
          <button className="px-6 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 font-medium">
            Reset to Default
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Color Preview</h3>
        <div className="grid grid-cols-5 gap-4">
          {Object.entries(colors).map(([key, value]) => (
            <div key={key} className="text-center">
              <div
                className="w-full h-24 rounded-lg mb-2 border border-gray-200"
                style={{ backgroundColor: value }}
              ></div>
              <p className="text-xs text-gray-600 capitalize">{key}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
