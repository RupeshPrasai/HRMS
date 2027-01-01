import { CSSProperties } from 'react';
import { shiftColour, textOn } from '@/lib/shiftColours';

export interface Badge {
  code: string;
  style: CSSProperties;
}

const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)).toUpperCase();
};

const styleOf = (backgroundColor: string): CSSProperties => ({ backgroundColor, color: textOn(backgroundColor) });

/** A short, unique code and the colour of each shift, used in the roster and its legend. */
export function badges(shifts: { id: string; name: string; color: string | null }[]) {
  const used = new Set<string>();
  return new Map<string, Badge>(
    shifts.map((s) => {
      let code = initials(s.name);
      for (let n = 2; used.has(code); n++) code = `${initials(s.name).slice(0, 1)}${n}`;
      used.add(code);
      return [s.id, { code, style: styleOf(shiftColour(s)) }];
    }),
  );
}

/** For a day that still shows a shift which has since been deleted. */
export const fallbackBadge = (id: string, name: string): Badge => ({ code: initials(name), style: styleOf(shiftColour({ id })) });
