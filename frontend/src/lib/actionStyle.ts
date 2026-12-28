import { useSyncExternalStore } from 'react';

export const ACTION_KEY = 'hrms-action-style';
export const DEFAULT_ACTION = 'emoji';
const ACTION_EVENT = 'hrms-action-style-change';

/** How Edit and Delete buttons are drawn; the icons live in components/ActionButtons.tsx. */
export const ACTION_STYLES = {
  emoji: { label: 'Colour Icons', note: 'Pencil and bin pictures' },
  outline: { label: 'Outline Icons', note: 'Thin line pencil and bin' },
  solid: { label: 'Solid Icons', note: 'Filled pencil and bin' },
  square: { label: 'Box & Cross', note: 'Pencil in a box, and a cross' },
  circle: { label: 'Round Buttons', note: 'Line icons in tinted circles' },
  text: { label: 'Text', note: 'The words Edit and Delete' },
  iconText: { label: 'Icon and Text', note: 'Line icon followed by the word' },
};

export type ActionStyle = keyof typeof ACTION_STYLES;

export function getStoredAction(): ActionStyle {
  const v = localStorage.getItem(ACTION_KEY);
  return v && Object.prototype.hasOwnProperty.call(ACTION_STYLES, v) ? (v as ActionStyle) : DEFAULT_ACTION;
}

export function applyAction(key: ActionStyle) {
  localStorage.setItem(ACTION_KEY, key);
  window.dispatchEvent(new Event(ACTION_EVENT));
}

/** 'storage' covers other tabs and the setup screen's iframe. */
function subscribe(onChange: () => void) {
  window.addEventListener(ACTION_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(ACTION_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useActionStyle(): ActionStyle {
  return useSyncExternalStore(subscribe, getStoredAction, () => DEFAULT_ACTION as ActionStyle);
}
