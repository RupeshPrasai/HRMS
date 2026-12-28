'use client';

import { useEffect, useState } from 'react';
import { applyMode, useColorMode } from '@/lib/colorMode';
import {
  THEMES,
  HEADER_THEMES,
  HEADER_SUGGESTIONS,
  DEFAULT_THEME,
  DEFAULT_HEADER,
  applyTheme,
  applyHeader,
  applyTopbar,
  headerVars,
  getStoredTheme,
  getStoredHeader,
  getStoredTopbar,
} from '@/lib/theme';

/** Banner gradient for one header option, independent of the one currently applied. */
function swatch(key: string) {
  const v = headerVars(key);
  return `linear-gradient(to right, rgb(${v['--h-from']}), rgb(${v['--h-to']}))`;
}

const card = (selected: boolean) =>
  `rounded-xl border-2 p-3 text-center transition ${
    selected ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
  }`;

export default function AppearancePage() {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [header, setHeader] = useState(DEFAULT_HEADER);
  const [topbar, setTopbar] = useState(false);
  const mode = useColorMode();

  useEffect(() => {
    setTheme(getStoredTheme());
    setHeader(getStoredHeader());
    setTopbar(getStoredTopbar());
  }, []);

  const chooseTheme = (key: string) => {
    setTheme(key);
    applyTheme(key);
  };

  const chooseHeader = (key: string) => {
    setHeader(key);
    applyHeader(key);
  };

  const toggleTopbar = (on: boolean) => {
    setTopbar(on);
    applyTopbar(on);
  };

  const suggested = HEADER_SUGGESTIONS[theme] || [];

  const headerOption = (key: string, note?: string) => (
    <button key={key} onClick={() => chooseHeader(key)} className={card(header === key)}>
      <span className="block h-10 rounded-lg" style={{ background: swatch(key) }} />
      <span className="block mt-2 text-sm font-medium text-gray-800">{HEADER_THEMES[key].label}</span>
      {note && <span className="block text-xs text-gray-500">{note}</span>}
      {header === key && <span className="block text-xs text-indigo-700">Selected</span>}
    </button>
  );

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Appearance</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">
        Choose the colours used for buttons and headers across the application. They are saved on this browser.
      </p>

      <h2 className="text-base font-semibold text-gray-900 mb-3">Theme</h2>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
        {([['light', '☀️', 'Light'], ['dark', '🌙', 'Dark'], ['colour-light', '🌈', 'Colour Light'], ['colour-dark', '🌌', 'Colour Dark']] as const).map(([key, icon, label]) => (
          <button key={key} onClick={() => applyMode(key)} aria-pressed={mode === key} className={card(mode === key)}>
            <span className="block text-2xl">{icon}</span>
            <span className="block mt-2 text-sm font-medium text-gray-800">{label}</span>
            {mode === key && <span className="block text-xs text-indigo-700">Selected</span>}
          </button>
        ))}
        <p className="col-span-full text-xs text-gray-500">The Colour themes also paint the menus and buttons in the button colour chosen below.</p>
      </div>

      <h2 className="text-base font-semibold text-gray-900 mb-3">Button colour</h2>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {Object.entries(THEMES).map(([key, t]) => (
          <button key={key} onClick={() => chooseTheme(key)} className={card(theme === key)}>
            <span className="block h-10 rounded-lg" style={{ background: t.base }} />
            <span className="block mt-2 text-sm font-medium text-gray-800">{t.label}</span>
            {theme === key && <span className="block text-xs text-indigo-700">Selected</span>}
          </button>
        ))}
      </div>

      <h2 className="text-base font-semibold text-gray-900 mt-8">Header colour</h2>
      <p className="text-sm text-gray-600 mt-1 mb-3">Used on employee cards and company structure boxes.</p>

      <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
        Suggested for {THEMES[theme].label} buttons
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {suggested.map((key, i) => headerOption(key, i === 0 ? 'Best match' : undefined))}
      </div>

      <p className="text-xs font-semibold text-gray-500 uppercase mt-5 mb-2">Other options</p>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {Object.keys(HEADER_THEMES)
          .filter((key) => !suggested.includes(key))
          .map((key) => headerOption(key))}
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm text-gray-800">
        <input type="checkbox" className="w-4 h-4 accent-indigo-600" checked={topbar} onChange={(e) => toggleTopbar(e.target.checked)} />
        Also colour the top bar
      </label>

      <div className="mt-8 p-5 bg-white border border-gray-200 rounded-xl">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Preview</p>
        <div className="header-level-1 rounded-t-lg px-4 py-2 text-sm font-semibold">Header</div>
        <div className="header-banner h-12 rounded-b-lg mb-4" />
        <div className="flex gap-3">
          <button className="px-5 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-full hover:bg-indigo-700">
            Primary
          </button>
          <button className="px-5 py-2 bg-white text-gray-700 text-sm font-semibold rounded-full border border-gray-300 hover:bg-gray-50">
            Secondary
          </button>
        </div>
      </div>
    </div>
  );
}
