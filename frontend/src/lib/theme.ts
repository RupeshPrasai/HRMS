import { CATEGORIES, Category, storageKey, styleAttr } from './fieldStyles';

export const MODE_KEY = 'hrms-color-mode';
export const THEME_KEY = 'hrms-button-theme';
export const DEFAULT_THEME = 'blue';

export const THEMES: Record<string, { label: string; base: string }> = {
  black: { label: 'Black', base: '#111827' },
  blue: { label: 'Blue', base: '#2f54e0' },
  red: { label: 'Red', base: '#dc2626' },
  purple: { label: 'Purple', base: '#7c3aed' },
  green: { label: 'Light Green', base: '#22a55b' },
  royalblue: { label: 'Royal Blue', base: '#1e40af' },
  royalpurple: { label: 'Royal Purple', base: '#5b21b6' },
  indigo: { label: 'Indigo', base: '#4338ca' },
  navyblue: { label: 'Navy', base: '#1e3a5f' },
  peacock: { label: 'Peacock', base: '#0e7490' },
  emerald: { label: 'Emerald', base: '#047857' },
  forestgreen: { label: 'Forest Green', base: '#166534' },
  wine: { label: 'Wine', base: '#831843' },
  rose: { label: 'Rose', base: '#be185d' },
  gold: { label: 'Antique Gold', base: '#92610a' },
  graphite: { label: 'Graphite', base: '#475569' },
};

export const HEADER_KEY = 'hrms-header-theme';
export const TOPBAR_KEY = 'hrms-header-topbar';
export const DEFAULT_HEADER = 'match';

/** 'match' and 'soft' follow the button colour; the others have a fixed base, and `to` blends into a second colour. */
export const HEADER_THEMES: Record<string, { label: string; base?: string; to?: string }> = {
  match: { label: 'Match Buttons' },
  soft: { label: 'Soft Tint' },
  navy: { label: 'Navy', base: '#0a4b82' },
  slate: { label: 'Slate', base: '#334155' },
  charcoal: { label: 'Charcoal', base: '#1f2937' },
  teal: { label: 'Teal', base: '#0f766e' },
  forest: { label: 'Forest', base: '#166534' },
  royal: { label: 'Royal Blue', base: '#1d4ed8' },
  plum: { label: 'Plum', base: '#581c87' },
  burgundy: { label: 'Burgundy', base: '#881337' },
  sapphire: { label: 'Royal Sapphire', base: '#172554', to: '#2563eb' },
  amethyst: { label: 'Royal Amethyst', base: '#3b0764', to: '#7c3aed' },
  imperial: { label: 'Imperial', base: '#1e1b4b', to: '#7e22ce' },
  regalgold: { label: 'Regal Gold', base: '#451a03', to: '#a16207' },
  velvet: { label: 'Red Velvet', base: '#4c0519', to: '#be123c' },
  emeraldsea: { label: 'Emerald Sea', base: '#064e3b', to: '#0d9488' },
  ocean: { label: 'Ocean', base: '#0c4a6e', to: '#0891b2' },
  twilight: { label: 'Twilight', base: '#312e81', to: '#be185d' },
  aurora: { label: 'Aurora', base: '#1d4ed8', to: '#0f766e' },
  midnight: { label: 'Midnight', base: '#020617', to: '#1e3a8a' },
};

/** Header colours that suit each button colour, best first. */
export const HEADER_SUGGESTIONS: Record<string, string[]> = {
  black: ['charcoal', 'slate', 'navy'],
  blue: ['navy', 'slate', 'soft'],
  red: ['charcoal', 'burgundy', 'soft'],
  purple: ['plum', 'slate', 'soft'],
  green: ['forest', 'teal', 'navy'],
  royalblue: ['sapphire', 'midnight', 'aurora'],
  royalpurple: ['amethyst', 'imperial', 'twilight'],
  indigo: ['imperial', 'sapphire', 'twilight'],
  navyblue: ['midnight', 'navy', 'ocean'],
  peacock: ['ocean', 'aurora', 'emeraldsea'],
  emerald: ['emeraldsea', 'forest', 'aurora'],
  forestgreen: ['forest', 'emeraldsea', 'soft'],
  wine: ['velvet', 'burgundy', 'twilight'],
  rose: ['twilight', 'velvet', 'soft'],
  gold: ['regalgold', 'charcoal', 'midnight'],
  graphite: ['slate', 'charcoal', 'midnight'],
};

export const FIELD_KEY = 'hrms-field-style';
export const DEFAULT_FIELD = 'default';

/** Shapes for text boxes and dropdowns; the CSS for each lives in globals.css. */
export const FIELD_STYLES: Record<string, { label: string; note: string }> = {
  default: { label: 'Default', note: 'As each screen is designed' },
  rounded: { label: 'Slightly Rounded', note: 'Small, soft corners' },
  curved: { label: 'Curved', note: 'Larger curved corners' },
  pill: { label: 'Pill', note: 'Fully round ends' },
  square: { label: 'Square', note: 'Sharp corners' },
  filled: { label: 'Filled', note: 'Shaded, no visible border' },
  underline: { label: 'Underline', note: 'Bottom line only' },
};

export const FONT_KEY = 'hrms-font-style';
export const DEFAULT_FONT = 'default';

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
// Positive = mix with white, negative = mix with black, 0 = the base colour.
const MIX: Record<number, number> = {
  50: 0.94, 100: 0.88, 200: 0.76, 300: 0.58, 400: 0.3, 500: 0.12,
  600: 0, 700: -0.15, 800: -0.3, 900: -0.45,
};

function channels(hex: string, shade: number): string {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const m = MIX[shade];
  const target = m >= 0 ? 255 : 0;
  return rgb.map((c) => Math.round(c + (target - c) * Math.abs(m))).join(' ');
}

/** CSS variables (--c-50 ... --c-900) for a theme. */
export function themeVars(key: string): Record<string, string> {
  const t = THEMES[key] || THEMES[DEFAULT_THEME];
  return Object.fromEntries(SHADES.map((s) => [`--c-${s}`, channels(t.base, s)]));
}

/** CSS variables used by headers: banner gradient, three box levels and the text colour. */
export function headerVars(key: string): Record<string, string> {
  const k = HEADER_THEMES[key] ? key : DEFAULT_HEADER;
  const { base, to } = HEADER_THEMES[k];
  const shade = (s: number) => (base ? channels(base, s) : `var(--c-${s})`);
  const soft = k === 'soft';
  return {
    '--h-from': shade(soft ? 200 : 800),
    '--h-to': to ? channels(to, 600) : shade(soft ? 50 : 400),
    '--h-1': shade(soft ? 100 : 600),
    '--h-2': shade(soft ? 100 : 500),
    '--h-3': shade(soft ? 50 : 400),
    '--h-fg': soft ? 'var(--c-900)' : '255 255 255',
    // Text on white in the header's own colour; the soft tint is too pale to read.
    '--h-text': soft ? 'var(--c-900)' : shade(600),
  };
}

export function getStoredTheme(): string {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  const v = localStorage.getItem(THEME_KEY);
  return v && THEMES[v] ? v : DEFAULT_THEME;
}

export function getStoredHeader(): string {
  if (typeof window === 'undefined') return DEFAULT_HEADER;
  const v = localStorage.getItem(HEADER_KEY);
  return v && HEADER_THEMES[v] ? v : DEFAULT_HEADER;
}

export function getStoredTopbar(): boolean {
  return typeof window !== 'undefined' && localStorage.getItem(TOPBAR_KEY) === 'on';
}

function setVars(vars: Record<string, string>) {
  for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty(k, v);
}

export function applyTheme(key: string) {
  setVars(themeVars(key));
  localStorage.setItem(THEME_KEY, key);
}

export function applyHeader(key: string) {
  setVars(headerVars(key));
  localStorage.setItem(HEADER_KEY, key);
}

export function applyTopbar(on: boolean) {
  document.documentElement.toggleAttribute('data-color-topbar', on);
  localStorage.setItem(TOPBAR_KEY, on ? 'on' : 'off');
}

export function getStoredField(): string {
  if (typeof window === 'undefined') return DEFAULT_FIELD;
  const v = localStorage.getItem(FIELD_KEY);
  return v && FIELD_STYLES[v] ? v : DEFAULT_FIELD;
}

export function applyField(key: string) {
  document.documentElement.setAttribute('data-field-style', key);
  localStorage.setItem(FIELD_KEY, key);
}

export function getStoredFont(): string {
  if (typeof window === 'undefined') return DEFAULT_FONT;
  return localStorage.getItem(FONT_KEY) || DEFAULT_FONT;
}

/** The CSS for each font is built in fonts.ts. */
export function applyFont(key: string) {
  document.documentElement.setAttribute('data-font', key);
  localStorage.setItem(FONT_KEY, key);
}

/**
 * Inline script run before first paint so the saved colours never flash.
 * It also re-applies them when they change in another frame or tab
 * (the setup screen shows this page inside an iframe).
 */
export function themeBootScript(): string {
  const map = (keys: object, fn: (k: string) => Record<string, string>) =>
    JSON.stringify(Object.fromEntries(Object.keys(keys).map((k) => [k, fn(k)])));
  return `(function(){var t=${map(THEMES, themeVars)},h=${map(HEADER_THEMES, headerVars)};
function a(){try{var r=document.documentElement,v=Object.assign({},t[localStorage.getItem(${JSON.stringify(THEME_KEY)})],h[localStorage.getItem(${JSON.stringify(HEADER_KEY)})]);
for(var p in v)r.style.setProperty(p,v[p]);var m=localStorage.getItem(${JSON.stringify(MODE_KEY)})||'';r.classList.toggle('dark',/dark$/.test(m));r.toggleAttribute('data-colour',/^colour/.test(m));r.toggleAttribute('data-color-topbar',localStorage.getItem(${JSON.stringify(TOPBAR_KEY)})==='on');
r.setAttribute('data-field-style',localStorage.getItem(${JSON.stringify(FIELD_KEY)})||${JSON.stringify(DEFAULT_FIELD)});
r.setAttribute('data-font',localStorage.getItem(${JSON.stringify(FONT_KEY)})||${JSON.stringify(DEFAULT_FONT)});
${JSON.stringify((Object.keys(CATEGORIES) as Category[]).map((c) => [styleAttr(c), storageKey(c)]))}.forEach(function(x){r.setAttribute(x[0],localStorage.getItem(x[1])||'default');});}catch(e){}}
a();window.addEventListener('storage',a);})();`;
}
