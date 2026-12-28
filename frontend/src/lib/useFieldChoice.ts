import { useSyncExternalStore } from 'react';
import { CATEGORIES, Category, storageKey, styleAttr } from './fieldStyles';

const EVENT = 'hrms-field-choice-change';

function stored(c: Category): string {
  const v = localStorage.getItem(storageKey(c));
  return v && Object.prototype.hasOwnProperty.call(CATEGORIES[c].options, v) ? v : 'default';
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useFieldChoice(c: Category): [string, (key: string) => void] {
  const value = useSyncExternalStore(subscribe, () => stored(c), () => 'default');
  const choose = (key: string) => {
    localStorage.setItem(storageKey(c), key);
    document.documentElement.setAttribute(styleAttr(c), key);
    window.dispatchEvent(new Event(EVENT));
  };
  return [value, choose];
}
