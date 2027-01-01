'use client';

import { CATEGORIES, styleAttr } from '@/lib/fieldStyles';
import { useFieldChoice } from '@/lib/useFieldChoice';
import { AVATARS, applyAvatar, useDefaultAvatar } from '@/lib/avatar';

function Person({ className }: { className: string }) {
  return (
    <svg data-photo viewBox="0 0 96 96" className={`${className} rounded-2xl bg-indigo-400`} fill="white" aria-hidden="true">
      <circle cx="48" cy="36" r="18" />
      <path d="M16 96c0-24 10-36 24-36h16c14 0 24 12 24 36z" />
    </svg>
  );
}

export default function PhotoStylePage() {
  const [style, choose] = useFieldChoice('photo');
  const avatar = useDefaultAvatar();

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Employee Photo Style</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">
        Choose how employee pictures are shown on profiles, lists and the directory. It is saved on this browser.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(CATEGORIES.photo.options).map(([key, o]) => (
          <button
            key={key}
            type="button"
            onClick={() => choose(key)}
            aria-pressed={style === key}
            className={`rounded-xl border-2 p-4 text-center transition ${
              style === key ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <span data-sample {...{ [styleAttr('photo')]: key }} className="flex justify-center">
              <Person className="w-20 h-20" />
            </span>
            <span className="block mt-3 text-sm font-medium text-gray-800">{o.label}</span>
            <span className="block text-xs text-gray-500">{o.note}</span>
            {style === key && <span className="block text-xs text-indigo-700">Selected</span>}
          </button>
        ))}
      </div>

      <h2 className="text-lg font-bold text-gray-900 mt-8">Default Avatar</h2>
      <p className="text-sm text-gray-600 mt-1 mb-4">Shown for anyone who has no photo. It is saved on this browser.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(AVATARS).map(([key, o]) => (
          <button
            key={key}
            type="button"
            onClick={() => applyAvatar(key)}
            aria-pressed={avatar === key}
            className={`rounded-xl border-2 p-4 text-center transition ${
              avatar === key ? 'border-indigo-600 bg-indigo-50' : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <span className="flex justify-center">
              {o.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img data-photo src={o.src} alt="" className="w-20 h-20 rounded-2xl" />
              ) : (
                <span data-photo className="w-20 h-20 rounded-2xl bg-indigo-100 text-indigo-700 text-2xl font-bold flex items-center justify-center">AB</span>
              )}
            </span>
            <span className="block mt-3 text-sm font-medium text-gray-800">{o.label}</span>
            {avatar === key && <span className="block text-xs text-indigo-700">Selected</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
