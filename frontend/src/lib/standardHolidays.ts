import countries from '@/data/holidays/countries.json';
import { bsToAd } from './bsCalendar';

/**
 * Standard public holidays by country and year, from src/data/holidays (copied from BambooHR's
 * list in December 2026). Dates move each year, so a new year needs a new file.
 */
const FILES = {
  2026: () => import('@/data/holidays/2026.json'),
  2027: () => import('@/data/holidays/2027.json'),
  2028: () => import('@/data/holidays/2028.json'),
} as const;

export const STANDARD_YEARS = Object.keys(FILES).map(Number);

export const countryName = (code: string) => (countries as Record<string, string>)[code] ?? code;

export interface StandardHoliday {
  key: string;
  name: string;
  date: string;
  end: string;
}

export interface StandardCountry {
  code: string;
  name: string;
  holidays: StandardHoliday[];
  /** The source has nothing for this year: only holidays with a fixed date are listed. */
  fixedOnly: boolean;
}

/** Nepal holidays on a fixed Bikram Sambat (month, day) or calendar date, for years the data lacks. */
const NEPAL_BS: [string, number, number][] = [
  ['Nepali New Year', 1, 1],
  ['Republic Day', 2, 15],
  ['Constitution Day', 6, 3],
  ['Prithvi Jayanti', 9, 27],
  ['Maghe Sankranti', 10, 1],
  ['Martyrs’ Day', 10, 16],
  ['Democracy Day', 11, 7],
];
const NEPAL_AD: [string, string][] = [
  ['International Women’s Day', '03-08'],
  ['Labour Day', '05-01'],
];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function nepalFixed(year: number): string[][] {
  const fromBs = NEPAL_BS.map(([name, month, day]) => {
    // A BS date falls once in an AD year, in one of the two BS years that overlap it.
    const date = [year + 56, year + 57]
      .map((bsYear) => iso(bsToAd({ year: bsYear, month: month - 1, day })))
      .find((d) => d.startsWith(`${year}-`))!;
    return [name, date];
  });
  return [...fromBs, ...NEPAL_AD.map(([name, day]) => [name, `${year}-${day}`])].sort((a, b) => a[1].localeCompare(b[1]));
}

export async function loadStandardHolidays(year: number): Promise<StandardCountry[]> {
  const file = FILES[year as keyof typeof FILES];
  if (!file) return [];
  const data: Record<string, string[][]> = { ...(await file()).default };
  const fixedOnly = new Set<string>();
  if (!data.NP) {
    data.NP = nepalFixed(year);
    fixedOnly.add('NP');
  }
  return Object.entries(data)
    .map(([code, rows]) => ({
      code,
      name: countryName(code),
      fixedOnly: fixedOnly.has(code),
      holidays: rows.map(([name, date, end]) => ({ key: `${code}|${date}|${name}`, name, date, end: end ?? date })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
