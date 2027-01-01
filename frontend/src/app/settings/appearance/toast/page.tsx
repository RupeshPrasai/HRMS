'use client';

import { ToastCard, showToast } from '@/components/Toast';
import {
  applyToast,
  DEFAULT_TOAST,
  TOAST_KINDS,
  TOAST_LOOKS,
  TOAST_POSITIONS,
  ToastKind,
  ToastLook,
  ToastPosition,
  useToastSettings,
} from '@/lib/toastStyle';

const SAMPLES: Record<ToastKind, string> = {
  success: 'Holiday added',
  delete: 'Holiday deleted',
  error: 'Could not save the holiday',
  warning: 'Please check the dates',
  info: 'Nothing has changed',
};

const card = (selected: boolean) =>
  `rounded-xl border-2 p-3 text-left transition ${selected ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'}`;

export default function ToastStylePage() {
  const settings = useToastSettings();
  const kinds = Object.keys(TOAST_KINDS) as ToastKind[];

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Toast Messages</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">
        The messages shown after something is added, updated or deleted. It is saved on this browser.
      </p>

      <h2 className="text-sm font-semibold text-gray-900 mb-2">Position</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {(Object.keys(TOAST_POSITIONS) as ToastPosition[]).map((position) => (
          <button
            key={position}
            type="button"
            aria-pressed={settings.position === position}
            onClick={() => {
              applyToast({ ...settings, position });
              showToast(`Messages will appear here: ${TOAST_POSITIONS[position].toLowerCase()}`, 'success');
            }}
            className={`${card(settings.position === position)} text-sm font-medium text-gray-800 text-center`}
          >
            {TOAST_POSITIONS[position]}
          </button>
        ))}
      </div>

      <h2 className="text-sm font-semibold text-gray-900 mb-2">Style</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        {(Object.keys(TOAST_LOOKS) as ToastLook[]).map((look) => (
          <div key={look} className={`relative ${card(settings.look === look)}`}>
            <div className="pointer-events-none" aria-hidden>
              <ToastCard toast={{ id: look, message: SAMPLES.success, type: 'success' }} settings={{ ...settings, look }} />
            </div>
            <span className="block mt-2 text-sm font-medium text-gray-800 text-center">{TOAST_LOOKS[look].label}</span>
            <span className="block text-xs text-gray-500 text-center">{TOAST_LOOKS[look].note}</span>
            {/* Covers the sample, which is a picture only. */}
            <button
              type="button"
              onClick={() => applyToast({ ...settings, look })}
              className="absolute inset-0 rounded-xl"
              aria-label={TOAST_LOOKS[look].label}
              aria-pressed={settings.look === look}
            />
          </div>
        ))}
      </div>

      <h2 className="text-sm font-semibold text-gray-900 mb-2">Colours</h2>
      <div className="space-y-2">
        {kinds.map((kind) => (
          <div key={kind} className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 w-44 text-sm text-gray-800">
              <input
                type="color"
                value={settings.colors[kind]}
                onChange={(e) => applyToast({ ...settings, colors: { ...settings.colors, [kind]: e.target.value } })}
                className="w-9 h-8 rounded border border-gray-300 cursor-pointer"
              />
              {TOAST_KINDS[kind]}
            </label>
            <div className="pointer-events-none flex-1 min-w-[16rem] max-w-sm" aria-hidden>
              <ToastCard toast={{ id: kind, message: SAMPLES[kind], type: kind }} settings={settings} />
            </div>
            <button type="button" onClick={() => showToast(SAMPLES[kind], kind)} className="text-sm text-indigo-600 hover:underline">
              Try it
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => applyToast(DEFAULT_TOAST)}
        className="mt-6 px-4 py-2 rounded-lg border border-gray-300 text-sm text-gray-700 hover:bg-gray-50"
      >
        Reset to default
      </button>
    </div>
  );
}
