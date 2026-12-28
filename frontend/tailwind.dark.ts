import colors from 'tailwindcss/colors';
import plugin from 'tailwindcss/plugin';

/**
 * Light and dark palettes. Screens keep their usual classes (bg-white, text-gray-700 ...);
 * those classes read CSS variables, and html.dark swaps the values.
 * text-white is left alone, so text on coloured buttons stays white.
 */
type Use = 'bg' | 'tx' | 'bd';
const light: Record<string, string> = {};
const dark: Record<string, string> = {};
const maps: Record<Use, Record<string, any>> = { bg: {}, tx: {}, bd: {} };

const rgb = (hex: string) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const SURFACE = [23, 30, 46];
const tint = (hex: string, amount: number) => rgb(hex).map((c, i) => Math.round(SURFACE[i] + (c - SURFACE[i]) * amount)).join(' ');

function add(use: Use, color: string, shade: string, lightValue: string, darkValue: string) {
  const name = `--${use}-${color}${shade ? `-${shade}` : ''}`;
  light[name] = lightValue;
  dark[name] = darkValue;
  const value = `rgb(var(${name}) / <alpha-value>)`;
  if (shade) (maps[use][color] ||= {})[shade] = value;
  else maps[use][color] = value;
}

add('bg', 'white', '', '255 255 255', SURFACE.join(' '));

const NEUTRAL: Record<Use, Record<string, string>> = {
  bg: { 50: '15 20 32', 100: '32 41 60', 200: '45 55 76', 300: '62 74 98', 400: '100 112 135' },
  tx: { 400: '120 132 153', 500: '150 162 182', 600: '176 187 204', 700: '209 217 228', 800: '226 232 240', 900: '241 245 249' },
  bd: { 100: '36 45 64', 200: '45 55 76', 300: '66 78 102', 400: '90 103 128' },
};
for (const color of ['gray', 'slate'] as const) {
  for (const use of ['bg', 'tx', 'bd'] as const) {
    for (const [shade, value] of Object.entries(NEUTRAL[use])) {
      add(use, color, shade, rgb((colors[color] as any)[shade]).join(' '), value);
    }
  }
}

for (const color of ['red', 'green', 'blue', 'amber', 'yellow', 'purple', 'teal', 'orange', 'pink', 'emerald'] as const) {
  const scale = colors[color] as any;
  const own = (shade: number) => rgb(scale[shade]).join(' ');
  [[50, 0.14], [100, 0.22], [200, 0.32]].forEach(([s, a]) => add('bg', color, String(s), own(s), tint(scale[500], a)));
  [[600, 400], [700, 300], [800, 200], [900, 200]].forEach(([s, d]) => add('tx', color, String(s), own(s), own(d)));
  [[100, 0.3], [200, 0.4], [300, 0.5]].forEach(([s, a]) => add('bd', color, String(s), own(s), tint(scale[500], a)));
}

// Indigo follows the button colour chosen under Appearance (the --c-* variables).
const theme = (shade: number) => `var(--c-${shade})`;
[[50, 900], [100, 900], [200, 800]].forEach(([s, d]) => add('bg', 'indigo', String(s), theme(s), theme(d)));
[[600, 300], [700, 300], [800, 200], [900, 100]].forEach(([s, d]) => add('tx', 'indigo', String(s), theme(s), theme(d)));
[[100, 800], [200, 800], [300, 700]].forEach(([s, d]) => add('bd', 'indigo', String(s), theme(s), theme(d)));

export const darkColors = {
  backgroundColor: maps.bg,
  textColor: maps.tx,
  borderColor: maps.bd,
  // from-blue-50 and the like are panel backgrounds.
  gradientColorStops: maps.bg,
};

export const darkPalette = plugin(({ addBase }) => {
  addBase({ ':root': light, 'html.dark': { ...dark, 'color-scheme': 'dark' } });
});
