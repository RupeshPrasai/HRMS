/**
 * Styles for the calendar, checkboxes, radio buttons, file upload and field labels
 * (Settings > Appearance > Form Field Style). Text box shapes live in theme.ts / globals.css.
 *
 * Each choice is an attribute on <html>. The same rules also work on a
 * [data-sample] box, so the settings page can show every option side by side.
 */
export type Category = 'calendar' | 'check' | 'radio' | 'file' | 'label' | 'photo';

interface Option {
  label: string;
  note: string;
}

export const CATEGORIES: Record<Category, { title: string; options: Record<string, Option> }> = {
  calendar: {
    title: 'Calendar',
    options: {
      default: { label: 'Circle', note: 'Round selected day' },
      rounded: { label: 'Rounded', note: 'Soft square days' },
      square: { label: 'Square', note: 'Sharp corners' },
      grid: { label: 'Grid', note: 'Lines between days' },
      band: { label: 'Colour Header', note: 'Month bar in colour' },
      soft: { label: 'Soft Tint', note: 'Shaded day tiles' },
      marker: { label: 'Underline', note: 'Bar under the day' },
      arrows: { label: 'Round Arrows', note: 'Pill buttons, grey header' },
    },
  },
  check: {
    title: 'Checkboxes',
    options: {
      default: { label: 'Default', note: 'As each screen is designed' },
      rounded: { label: 'Rounded', note: 'Soft corners' },
      circle: { label: 'Circle', note: 'Round with a tick' },
      square: { label: 'Square', note: 'Sharp, bold border' },
      outline: { label: 'Outline', note: 'Coloured tick on white' },
      soft: { label: 'Soft Tint', note: 'Light fill' },
      switch: { label: 'Switch', note: 'On / off slider' },
    },
  },
  radio: {
    title: 'Radio Buttons',
    options: {
      default: { label: 'Default', note: 'As each screen is designed' },
      dot: { label: 'Dot', note: 'Ring with centre dot' },
      ring: { label: 'Thick Ring', note: 'Border fills in' },
      tick: { label: 'Tick', note: 'Filled with a tick' },
      square: { label: 'Square', note: 'Square with centre' },
      halo: { label: 'Halo', note: 'Soft glow when chosen' },
      large: { label: 'Large', note: 'Bigger and easier to tap' },
    },
  },
  file: {
    title: 'File Upload',
    options: {
      default: { label: 'Default', note: 'As each screen is designed' },
      solid: { label: 'Solid', note: 'Coloured button' },
      outline: { label: 'Outline', note: 'Coloured border' },
      soft: { label: 'Soft Tint', note: 'Light button' },
      pill: { label: 'Pill', note: 'Fully round button' },
      dashed: { label: 'Drop Box', note: 'Dashed area' },
      dark: { label: 'Dark', note: 'Black button' },
    },
  },
  label: {
    title: 'Field Labels',
    options: {
      default: { label: 'Default', note: 'As each screen is designed' },
      bold: { label: 'Bold', note: 'Dark and heavy' },
      caps: { label: 'Capitals', note: 'Small upper case' },
      muted: { label: 'Muted', note: 'Small and grey' },
      colour: { label: 'Coloured', note: 'Uses button colour' },
      bar: { label: 'Accent Bar', note: 'Line on the left' },
      large: { label: 'Large', note: 'Bigger, lighter text' },
    },
  },
  // Not a form field; chosen on its own page (Appearance > Employee Photo Style).
  photo: {
    title: 'Employee Photo',
    options: {
      default: { label: 'Default', note: 'As each screen is designed' },
      circle: { label: 'Circle', note: 'Fully round' },
      rounded: { label: 'Rounded', note: 'Soft corners' },
      square: { label: 'Square', note: 'Sharp corners' },
      ring: { label: 'Colour Ring', note: 'Round with button colour' },
      frame: { label: 'Photo Frame', note: 'White border and shadow' },
      hexagon: { label: 'Hexagon', note: 'Six sides' },
      leaf: { label: 'Leaf', note: 'Two round corners' },
    },
  },
};

export const storageKey = (c: Category) => `hrms-${c}-style`;
export const styleAttr = (c: Category) => `data-${c}-style`;

const C600 = 'rgb(var(--c-600))';
const C700 = 'rgb(var(--c-700))';
const C100 = 'rgb(var(--c-100))';

/** Matches inside the whole app, or inside one preview box. `pseudo` goes last (::picker etc.). */
function rule(c: Category, key: string, target: string, css: string, pseudo = ''): string {
  const attr = `[${styleAttr(c)}='${key}']`;
  return `html${attr} ${target}:not([data-sample] *)${pseudo},[data-sample]${attr} ${target}${pseudo}{${css}}`;
}

const svg = (body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'>${body}</svg>`)}")`;
const tick = (colour: string) =>
  svg(`<path d='M3.5 8.5l3 3 6-7' fill='none' stroke='${colour}' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/>`);
const dash = (colour: string) => svg(`<path d='M4 8h8' stroke='${colour}' stroke-width='2.4' stroke-linecap='round'/>`);

const BOX =
  'appearance:none;-webkit-appearance:none;flex-shrink:0;min-width:16px;min-height:16px;margin:0;vertical-align:middle;cursor:pointer;background:rgb(var(--bg-white)) center/100% no-repeat;border:1.5px solid #9ca3af;';

function checkCss(): string {
  const t = "input[type='checkbox']";
  const on = `${t}:is(:checked,:indeterminate)`;
  const make = (key: string, shape: string, fill: string, mark: string) =>
    rule('check', key, t, BOX + shape) +
    rule('check', key, on, `background-color:${fill};border-color:${C600};`) +
    rule('check', key, `${t}:checked`, `background-image:${tick(mark)};`) +
    rule('check', key, `${t}:indeterminate`, `background-image:${dash(mark)};`);
  const knob = 'radial-gradient(circle closest-side,#fff 75%,transparent 80%)';
  return (
    make('rounded', 'border-radius:5px;', C600, '#fff') +
    make('circle', 'border-radius:50%;', C600, '#fff') +
    make('square', 'border-radius:0;border:2px solid #374151;', C600, '#fff') +
    make('outline', 'border-radius:4px;border-width:2px;', '#fff', '#111827') +
    make('soft', `border-radius:5px;border-color:${C100};background-color:${C100};`, C100, '#111827') +
    rule(
      'check',
      'switch',
      t,
      `${BOX}width:2.25rem;height:1.25rem;border:0;border-radius:999px;background:${knob} left center/1.25rem 1.25rem no-repeat,#cbd5e1;transition:background-position .15s;`,
    ) +
    rule('check', 'switch', on, `background-position:right center,left center;background-color:${C600};`) +
    rule('check', 'switch', `${t}:checked`, `background:${knob} right center/1.25rem 1.25rem no-repeat,${C600};`) +
    rule('check', 'switch', `${t}:disabled`, 'opacity:.5;cursor:not-allowed;')
  );
}

function radioCss(): string {
  const t = "input[type='radio']";
  const on = `${t}:checked`;
  const base = `${BOX}border-radius:50%;`;
  return (
    rule('radio', 'dot', t, base) +
    rule('radio', 'dot', on, `border-color:${C600};background-image:radial-gradient(circle closest-side,${C600} 50%,transparent 58%);`) +
    rule('radio', 'ring', t, base) +
    rule('radio', 'ring', on, `border:5px solid ${C600};`) +
    rule('radio', 'tick', t, base) +
    rule('radio', 'tick', on, `border-color:${C600};background-color:${C600};background-image:${tick('#fff')};`) +
    rule('radio', 'square', t, `${BOX}border-radius:3px;`) +
    rule('radio', 'square', on, `border-color:${C600};background-image:linear-gradient(${C600},${C600});background-size:50% 50%;`) +
    rule('radio', 'halo', t, base) +
    rule('radio', 'halo', on, `border:4px solid ${C600};box-shadow:0 0 0 4px ${C100};`) +
    rule('radio', 'large', t, `${base}width:1.375rem;height:1.375rem;border-width:2px;`) +
    rule('radio', 'large', on, `border-color:${C600};background-image:radial-gradient(circle closest-side,${C600} 55%,transparent 62%);`)
  );
}

function fileCss(): string {
  const t = "input[type='file']";
  const button = (key: string, css: string) =>
    rule('file', key, t, `cursor:pointer;margin-right:12px;padding:6px 14px;font-size:.875rem;font-weight:600;border-radius:8px;${css}`, '::file-selector-button');
  return (
    button('solid', `background:${C600};color:#fff;border:1px solid ${C600};`) +
    button('outline', `background:rgb(var(--bg-white));color:${C700};border:1.5px solid ${C600};`) +
    button('soft', `background:${C100};color:${C700};border:1px solid ${C100};`) +
    button('pill', `background:${C600};color:#fff;border:1px solid ${C600};border-radius:999px;`) +
    button('dashed', 'background:rgb(var(--bg-white));color:rgb(var(--tx-gray-700));border:1px solid #d1d5db;') +
    rule('file', 'dashed', t, 'padding:14px;border:2px dashed #9ca3af;border-radius:12px;background:rgb(var(--bg-gray-50));') +
    button('dark', 'background:#111827;color:#fff;border:1px solid #111827;')
  );
}

function labelCss(): string {
  // Labels that wrap a checkbox, radio or file control are option text, not field names.
  const t = "label:not(:has([type='checkbox'],[type='radio'],[type='file']))";
  const make = (key: string, css: string) =>
    rule('label', key, t, css) +
    // A label may wrap its own field; keep the typed text unchanged.
    rule('label', key, `${t} :is(input,select,textarea)`, 'font-size:.875rem;font-weight:400;text-transform:none;letter-spacing:normal;color:rgb(var(--tx-gray-900));');
  return (
    make('bold', 'font-weight:700;color:rgb(var(--tx-gray-900));') +
    make('caps', 'font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:rgb(var(--tx-gray-600));') +
    make('muted', 'font-size:.75rem;font-weight:400;color:rgb(var(--tx-gray-500));') +
    make('colour', `font-weight:600;color:${C700};`) +
    make('bar', `border-left:3px solid ${C600};padding-left:8px;font-weight:600;`) +
    make('large', 'font-size:1rem;font-weight:400;color:rgb(var(--tx-gray-700));')
  );
}

function calendarCss(): string {
  const box = '[data-calendar]';
  const day = '[data-cal-day]';
  const sel = `${day}[data-selected]`;
  const shape = (key: string, radius: string) => rule('calendar', key, day, `border-radius:${radius};`);
  // The first and last things in the month bar are the previous and next arrows.
  const arrow = (end: 'first' | 'last') => `[data-cal-head]>:is(button,span):${end}-child`;
  const outlined = 'border:1px solid #9ca3af;border-radius:999px;background:rgb(var(--bg-white));';
  const pickArrow = `url("data:image/svg+xml,${encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'><path d='M1 1v14' stroke='#9ca3af'/><path d='M9 6h9l-4.5 5z' fill='#4b5563'/></svg>",
  )}")`;
  const roundArrows =
    rule('calendar', 'arrows', '[data-cal-head]', 'background:rgb(var(--bg-gray-50));border-radius:8px 8px 0 0;padding:8px;margin-bottom:0;align-items:center;') +
    rule('calendar', 'arrows', '[data-cal-week]', 'background:rgb(var(--bg-gray-50));border-radius:0 0 8px 8px;font-weight:600;') +
    (['first', 'last'] as const)
      .map(
        (end) =>
          rule('calendar', 'arrows', arrow(end), `${outlined}display:flex;align-items:center;justify-content:center;width:2.5rem;height:1.75rem;font-size:0;`) +
          rule('calendar', 'arrows', arrow(end), `content:'${end === 'first' ? '\\25C0' : '\\25B6'}';font-size:9px;`, '::before'),
      )
      .join('') +
    rule('calendar', 'arrows', '[data-cal-head] :is(select,span:not(:first-child,:last-child))', `${outlined}padding:2px 8px;font-weight:400;`) +
    // Month and Year: a divider and a small triangle in place of the browser's own arrow.
    rule(
      'calendar',
      'arrows',
      '[data-cal-head] :is(select,span:not(:first-child,:last-child))',
      `appearance:none!important;-webkit-appearance:none!important;min-width:4.75rem;padding:2px 30px 2px 12px!important;text-align:left;background-image:${pickArrow}!important;background-repeat:no-repeat!important;background-position:right 4px center!important;background-size:24px 16px!important;`,
    ) +
    rule('calendar', 'arrows', '[data-cal-head] select', 'display:none!important;', '::picker-icon') +
    // Single-letter weekdays.
    rule('calendar', 'arrows', '[data-cal-weekrest]', 'display:none;') +
    shape('arrows', '10px') +
    rule('calendar', 'arrows', sel, 'font-weight:700;');
  return (
    shape('rounded', '8px') +
    rule('calendar', 'rounded', box, 'border-radius:16px;') +
    shape('square', '0') +
    rule('calendar', 'square', box, 'border-radius:0;') +
    rule('calendar', 'grid', '[data-cal-grid]', 'row-gap:0;border-top:1px solid rgb(var(--bd-gray-200));border-left:1px solid rgb(var(--bd-gray-200));') +
    rule('calendar', 'grid', '[data-cal-grid]>*', 'border-right:1px solid rgb(var(--bd-gray-200));border-bottom:1px solid rgb(var(--bd-gray-200));') +
    rule('calendar', 'grid', day, 'width:100%;border-radius:0;') +
    rule('calendar', 'band', '[data-cal-head]', `background:${C600};border-radius:8px;padding:4px;color:#fff;`) +
    rule('calendar', 'band', '[data-cal-head] :is(select,span,button)', 'color:#fff;background:transparent;') +
    rule('calendar', 'band', '[data-cal-head] option', 'color:rgb(var(--tx-gray-900));background:rgb(var(--bg-white));') +
    rule('calendar', 'band', '[data-cal-head] button:hover', 'background:rgb(255 255 255 / .2);') +
    shape('soft', '10px') +
    rule('calendar', 'soft', `${day}:not([data-selected],[data-in-range],:disabled)`, 'background:#f3f4f6;') +
    rule('calendar', 'soft', sel, `background:${C100};color:${C700};font-weight:700;`) +
    roundArrows +
    shape('marker', '0') +
    rule('calendar', 'marker', sel, `background:transparent;color:${C700};font-weight:700;box-shadow:inset 0 -3px 0 ${C600};`)
  );
}

function photoCss(): string {
  const make = (key: string, css: string) => rule('photo', key, '[data-photo]', css);
  return (
    make('circle', 'border-radius:50%;') +
    make('rounded', 'border-radius:18%;') +
    make('square', 'border-radius:0;') +
    make('ring', `border-radius:50%;padding:3px;background-clip:content-box;box-shadow:0 0 0 3px ${C600};`) +
    make('frame', 'border-radius:4px;border:4px solid #fff;box-shadow:0 4px 14px rgb(15 23 42 / .25);') +
    make('hexagon', 'border-radius:0;clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%);') +
    make('leaf', 'border-radius:50% 8px;')
  );
}

export function fieldStylesCss(): string {
  return calendarCss() + checkCss() + radioCss() + fileCss() + labelCss() + photoCss();
}
