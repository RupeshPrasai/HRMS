import { useSyncExternalStore } from 'react';

/*
 * Picture shown for anyone without a photo (Settings > Appearance > Employee Photo Style).
 * Like the other appearance choices it is saved on this browser.
 */
const AVATAR_KEY = 'hrms-default-avatar';
const AVATAR_EVENT = 'hrms-default-avatar-change';
export const DEFAULT_AVATAR = 'panda';

const svg = (background: string, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${background}"/>${body}</svg>`)}`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`;
const eyes = (y: number, fill = '#1f2937', r = 4) => dot(36, y, r, fill) + dot(60, y, r, fill);
const smile = (y: number, stroke = '#1f2937') => `<path d="M40 ${y}q8 7 16 0" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>`;

/** `src: null` keeps each screen's own initials or placeholder. */
export const AVATARS: Record<string, { label: string; src: string | null }> = {
  panda: {
    label: 'Panda',
    src: svg('#7cc6e8', dot(26, 27, 13, '#1f2937') + dot(70, 27, 13, '#1f2937') + dot(48, 52, 31, '#fff') + dot(36, 47, 9, '#1f2937') + dot(60, 47, 9, '#1f2937') + eyes(47, '#fff', 3) + dot(48, 61, 4, '#1f2937') + smile(68)),
  },
  cat: {
    label: 'Cat',
    src: svg('#f6c453', shape('M20 48L22 12l24 20zM76 48L74 12 50 32z', '#6b7280') + dot(48, 55, 29, '#6b7280') + eyes(50, '#fde68a', 5) + shape('M44 61h8l-4 5z', '#fda4af') + smile(68, '#fff')),
  },
  fox: {
    label: 'Fox',
    src: svg('#8fd3b6', shape('M16 14l28 16-26 24zM80 14L52 30l26 24z', '#e8712b') + shape('M16 44q32-34 64 0L48 86z', '#e8712b') + shape('M16 44q20 8 32 42Q24 70 16 44zM80 44q-20 8-32 42 24-16 32-42z', '#fff') + eyes(48) + dot(48, 80, 5, '#1f2937')),
  },
  owl: {
    label: 'Owl',
    src: svg('#b9a7f0', shape('M20 20l18 10h20l18-10-2 40a26 26 0 01-52 0z', '#7c4a2d') + dot(36, 46, 13, '#fff') + dot(60, 46, 13, '#fff') + eyes(46, '#1f2937', 6) + shape('M42 58h12l-6 10z', '#f59e0b')),
  },
  robot: {
    label: 'Robot',
    src: svg('#f4a6b7', '<path d="M48 26V14" stroke="#475569" stroke-width="4"/>' + dot(48, 13, 5, '#475569') + '<rect x="18" y="26" width="60" height="52" rx="14" fill="#e2e8f0"/><rect x="26" y="36" width="44" height="22" rx="11" fill="#334155"/>' + eyes(47, '#67e8f9', 5) + smile(65, '#475569')),
  },
  person: {
    label: 'Person',
    src: svg('#6b7280', dot(48, 36, 18, '#fff') + shape('M16 96c0-24 10-36 24-36h16c14 0 24 12 24 36z', '#fff')),
  },
  initials: { label: 'Initials', src: null },
};

const stored = () => {
  const v = localStorage.getItem(AVATAR_KEY);
  return v && Object.prototype.hasOwnProperty.call(AVATARS, v) ? v : DEFAULT_AVATAR;
};

export function applyAvatar(key: string) {
  localStorage.setItem(AVATAR_KEY, key);
  window.dispatchEvent(new Event(AVATAR_EVENT));
}

/** 'storage' covers other tabs and the setup screen's iframe. */
function subscribe(onChange: () => void) {
  window.addEventListener(AVATAR_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(AVATAR_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useDefaultAvatar(): string {
  return useSyncExternalStore(subscribe, stored, () => DEFAULT_AVATAR);
}
