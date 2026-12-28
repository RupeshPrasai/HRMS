import { useSyncExternalStore } from 'react';

import { MODE_KEY } from './theme';

const MODE_EVENT = 'hrms-color-mode-change';

/** The "colour" themes also paint the menus and buttons in the button colour. */
export type ColorMode = 'light' | 'dark' | 'colour-light' | 'colour-dark';
const MODES: ColorMode[] = ['light', 'dark', 'colour-light', 'colour-dark'];

const getMode = (): ColorMode => MODES.find((m) => m === localStorage.getItem(MODE_KEY)) || 'light';

/** The same theme with light and dark swapped. */
export const flipMode = (m: ColorMode): ColorMode => (m.endsWith('dark') ? m.replace('dark', 'light') : m.replace('light', 'dark')) as ColorMode;

export function applyMode(mode: ColorMode) {
  localStorage.setItem(MODE_KEY, mode);
  document.documentElement.classList.toggle('dark', mode.endsWith('dark'));
  document.documentElement.toggleAttribute('data-colour', mode.startsWith('colour'));
  window.dispatchEvent(new Event(MODE_EVENT));
}

/** 'storage' covers other tabs and the setup screen's iframe. */
function subscribe(onChange: () => void) {
  window.addEventListener(MODE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(MODE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useColorMode(): ColorMode {
  return useSyncExternalStore(subscribe, getMode, () => 'light' as ColorMode);
}
