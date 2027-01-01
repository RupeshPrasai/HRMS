/** The ready-made colours for a shift, all dark enough for white text. */
export const SHIFT_COLOURS: [string, string][] = [
  ['#312e81', 'Indigo'],
  ['#c2410c', 'Orange'],
  ['#0f766e', 'Teal'],
  ['#7e22ce', 'Purple'],
  ['#be123c', 'Rose'],
  ['#0369a1', 'Blue'],
  ['#3f6212', 'Green'],
  ['#854d0e', 'Brown'],
];

/** The shift's own colour, or one picked from its id so that it stays the same as shifts come and go. */
export const shiftColour = (shift: { id: string; color?: string | null }) =>
  shift.color ?? SHIFT_COLOURS[Array.from(shift.id).reduce((sum, c) => sum + c.charCodeAt(0), 0) % SHIFT_COLOURS.length][0];

/** White or near-black, whichever reads better on the colour. */
export const textOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#111827' : '#ffffff';
};
