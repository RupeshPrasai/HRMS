export interface CsvRow {
  line: number;
  date: string;
  name: string;
  location: string;
  locationId: string | null;
  error: string;
}

/** One CSV line into fields; a field in double quotes may contain commas. */
function fields(line: string): string[] {
  const out: string[] = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (line[i + 1] === '"') value += line[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      out.push(value.trim());
      value = '';
    } else value += c;
  }
  out.push(value.trim());
  return out;
}

const isDate = (d: string) => {
  const time = Date.parse(`${d}T00:00:00Z`);
  // Re-formatting catches dates that roll over, such as 30 February.
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === d;
};

/** Rows of "date,name,location". The location is a location's name, "all" or empty. */
export function parseHolidayCsv(text: string, locations: { id: string; name: string }[]): CsvRow[] {
  return text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((raw, i) => ({ raw, line: i + 1 }))
    .filter(({ raw, line }) => raw.trim() && !(line === 1 && /^\s*"?date\b/i.test(raw)))
    .map(({ raw, line }) => {
      const [date = '', name = '', location = ''] = fields(raw);
      const everyone = !location || location.toLowerCase() === 'all';
      const match = everyone ? null : locations.find((l) => l.name.trim().toLowerCase() === location.toLowerCase());
      const error = !isDate(date)
        ? 'Date must be YYYY-MM-DD'
        : !name
          ? 'Name is missing'
          : name.length > 120
            ? 'Name is too long'
            : !everyone && !match
              ? 'No location with this name'
              : '';
      return { line, date, name, location: everyone ? 'all' : location, locationId: match?.id ?? null, error };
    });
}
