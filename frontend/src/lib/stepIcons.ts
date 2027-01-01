import { useSyncExternalStore } from 'react';

const STEP_ICON_KEY = 'hrms-step-icons';
const STEP_ICON_EVENT = 'hrms-step-icons-change';

/** Icons offered for each Employee Setup step, by step name in lower case. The first is the default. */
const OPTIONS: Record<string, string[]> = {
  personal: ['👤', '🧑', '🪪', '🙋', '📇', '🏠'],
  job: ['💼', '🏢', '🧑‍💼', '🛠️', '📌', '🗂️'],
  'time off': ['🏖️', '🌴', '✈️', '📅', '🛌', '☀️'],
  emergency: ['🚨', '🚑', '🆘', '☎️', '❤️‍🩹', '⚠️'],
  training: ['🎓', '📚', '🧑‍🏫', '📖', '💡', '🏋️'],
  certifications: ['🏅', '📜', '🏆', '🎖️', '✅', '⭐'],
  notes: ['📝', '🗒️', '✏️', '📋', '📌', '💬'],
  assets: ['💻', '🖥️', '📱', '🔑', '📦', '🚗'],
  benefits: ['🎁', '🏥', '💝', '🛡️', '☂️', '💰'],
  'expense tracking': ['🧾', '💳', '💵', '💸', '📊', '🧮'],
  'time in lieu': ['⏳', '⏰', '🕒', '🔄', '⚖️', '🌙'],
  'job requisition form': ['📋', '📨', '🔎', '🤝', '📢', '➕'],
  pip: ['📈', '🎯', '🚀', '🧭', '🔧', '📉'],
  documents: ['📄', '📁', '📎', '🗃️', '📑', '🗄️'],
  'system access': ['🔐', '🔑', '🛡️', '🔒', '👨‍💻', '⚙️'],
  // Subcategories. "Personal" and "Job" share the icon of the step with the same name.
  address: ['🏠', '📍', '🏡', '🗺️', '📮', '🏘️'],
  contact: ['📞', '📱', '☎️', '✉️', '📧', '📇'],
  'social links': ['🔗', '🌐', '💬', '📣', '👥', '📲'],
  compensation: ['💰', '💵', '💳', '🏦', '🪙', '📊'],
  'employment status': ['🪪', '✅', '📌', '🔖', '📋', '🟢'],
  'job information': ['🗂️', 'ℹ️', '📋', '💼', '🏢', '📌'],
  'employee self-service permissions': ['🛡️', '🔑', '✅', '⚙️', '🙋', '🔓'],
  'account activation': ['📨', '✉️', '🔔', '🚀', '🔓', '✅'],
  education: ['🎓', '📚', '🏫', '📖', '✏️', '🏛️'],
  'visa information': ['🛂', '🪪', '✈️', '🌍', '📘', '🗺️'],
  'drivers license details': ['🚗', '🪪', '🚘', '🛵', '🚦', '🔑'],
  'employment history': ['🕘', '📜', '📚', '⏳', '🧾', '📈'],
  'other emergency contacts': ['👥', '☎️', '📇', '🆘', '🤝', '📞'],
};
// For categories and subcategories added later.
const OTHER = ['📌', '📋', '⭐', '🗂️', '🔖', '🧩'];

const keyOf = (title: string) => title.trim().toLowerCase();

/** True when a group is named after the section it is in, so its heading or icon would repeat. */
export const sameTitle = (a = '', b = '') => keyOf(a) === keyOf(b);

export const iconOptions = (title: string): string[] => OPTIONS[keyOf(title)] || OTHER;

const stored = () => localStorage.getItem(STEP_ICON_KEY) || '{}';

function parse(raw: string): Record<string, string> {
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

/** Saves choices by name; an empty string means no icon. */
export function setIcons(entries: [string, string][]) {
  const next = parse(stored());
  for (const [name, icon] of entries) next[keyOf(name)] = icon;
  localStorage.setItem(STEP_ICON_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(STEP_ICON_EVENT));
}

export const setStepIcon = (title: string, icon: string) => setIcons([[title, icon]]);

/** Back to the default for one name. */
export function resetIcon(name: string) {
  const next = parse(stored());
  delete next[keyOf(name)];
  localStorage.setItem(STEP_ICON_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(STEP_ICON_EVENT));
}

export function resetStepIcons() {
  localStorage.removeItem(STEP_ICON_KEY);
  window.dispatchEvent(new Event(STEP_ICON_EVENT));
}

/** 'storage' covers other tabs and the setup screen's iframe. */
function subscribe(onChange: () => void) {
  window.addEventListener(STEP_ICON_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(STEP_ICON_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Every choice the user has made, by name in lower case. */
export function useChosenIcons() {
  const chosen = parse(useSyncExternalStore(subscribe, stored, () => '{}'));
  return (name: string): string | undefined => chosen[keyOf(name)];
}

/** Returns a lookup: step name -> the icon to show ('' for none). */
export function useStepIcons() {
  const chosen = useChosenIcons();
  return (title: string) => chosen(title) ?? iconOptions(title)[0];
}
