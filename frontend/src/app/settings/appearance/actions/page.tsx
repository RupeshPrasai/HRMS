'use client';

import ActionButtons from '@/components/ActionButtons';
import { ACTION_STYLES, ActionStyle, applyAction, useActionStyle } from '@/lib/actionStyle';

const noop = () => {};

export default function ActionStylePage() {
  const style = useActionStyle();

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Edit &amp; Delete Buttons</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">
        Choose how Edit and Delete appear in lists across the application. It is saved on this browser.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {(Object.keys(ACTION_STYLES) as ActionStyle[]).map((key) => (
          <div
            key={key}
            className={`relative rounded-xl border-2 p-3 transition ${
              style === key ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            {/* The sample is a picture only; the overlay button below takes the click. */}
            <div className="pointer-events-none h-10 flex items-center justify-center" aria-hidden>
              <ActionButtons variant={key} onEdit={noop} onDelete={noop} />
            </div>
            <span className="block mt-2 text-sm font-medium text-gray-800 text-center">{ACTION_STYLES[key].label}</span>
            <span className="block text-xs text-gray-500 text-center">{ACTION_STYLES[key].note}</span>
            {style === key && <span className="block text-xs text-indigo-700 text-center">Selected</span>}
            <button
              type="button"
              onClick={() => applyAction(key)}
              className="absolute inset-0 rounded-xl"
              aria-label={ACTION_STYLES[key].label}
              aria-pressed={style === key}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
