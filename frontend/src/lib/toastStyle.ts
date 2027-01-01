import { useSyncExternalStore } from 'react';

/** Where toast messages appear and how they look (Settings > Appearance > Toast Messages). */
export const TOAST_KEY = 'hrms-toast-style';
const TOAST_EVENT = 'hrms-toast-style-change';

export const TOAST_POSITIONS = {
  'top-right': 'Top right',
  'top-center': 'Top centre',
  'bottom-right': 'Bottom right',
  'bottom-center': 'Bottom centre',
};

export const TOAST_LOOKS = {
  soft: { label: 'Soft Tint', note: 'Light fill with border' },
  solid: { label: 'Solid', note: 'Filled with the colour' },
  bar: { label: 'Side Bar', note: 'White with a coloured edge' },
  dark: { label: 'Dark', note: 'Dark box, coloured icon' },
};

/** The kinds of message, each with its own colour. */
export const TOAST_KINDS = {
  success: 'Added / updated',
  delete: 'Deleted',
  error: 'Error',
  warning: 'Warning',
  info: 'Information',
};

export type ToastKind = keyof typeof TOAST_KINDS;
export type ToastPosition = keyof typeof TOAST_POSITIONS;
export type ToastLook = keyof typeof TOAST_LOOKS;

export interface ToastSettings {
  position: ToastPosition;
  look: ToastLook;
  colors: Record<ToastKind, string>;
}

export const DEFAULT_TOAST: ToastSettings = {
  position: 'top-right',
  look: 'soft',
  colors: { success: '#16a34a', delete: '#dc2626', error: '#dc2626', warning: '#d97706', info: '#2563eb' },
};

const has = (object: object, key: unknown) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(object, key);

function parse(raw: string | null): ToastSettings {
  if (!raw) return DEFAULT_TOAST;
  try {
    const saved = JSON.parse(raw);
    const colors = { ...DEFAULT_TOAST.colors };
    for (const kind of Object.keys(colors) as ToastKind[]) {
      if (/^#[0-9a-f]{6}$/i.test(saved.colors?.[kind])) colors[kind] = saved.colors[kind];
    }
    return {
      position: has(TOAST_POSITIONS, saved.position) ? saved.position : DEFAULT_TOAST.position,
      look: has(TOAST_LOOKS, saved.look) ? saved.look : DEFAULT_TOAST.look,
      colors,
    };
  } catch {
    return DEFAULT_TOAST;
  }
}

// The same object is returned until the stored text changes, as useSyncExternalStore requires.
let cache: { raw: string | null; value: ToastSettings } = { raw: null, value: DEFAULT_TOAST };
function stored(): ToastSettings {
  const raw = localStorage.getItem(TOAST_KEY);
  if (raw !== cache.raw) cache = { raw, value: parse(raw) };
  return cache.value;
}

export function applyToast(settings: ToastSettings) {
  localStorage.setItem(TOAST_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event(TOAST_EVENT));
}

/** 'storage' covers other tabs, and the setup screen around the settings frame. */
function subscribe(onChange: () => void) {
  window.addEventListener(TOAST_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(TOAST_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useToastSettings(): ToastSettings {
  return useSyncExternalStore(subscribe, stored, () => DEFAULT_TOAST);
}
