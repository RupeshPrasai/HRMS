import { BlockList, isIP } from 'net';

/** Ranges wider than this would amount to "anyone", which defeats the list. */
const MIN_PREFIX = { 4: 8, 6: 32 } as const;

/** "203.0.113.7, 198.51.100.0/24" → entries, or null if any entry is not an address or a range. */
function parse(list: string) {
  const entries = list.split(/[\s,]+/).filter(Boolean);
  const parsed = entries.map((entry) => {
    const [address, prefix, extra] = entry.split('/');
    const version = isIP(address) as 0 | 4 | 6;
    if (!version || extra !== undefined) return null;
    if (prefix === undefined) return { address, type: `ipv${version}` as const, prefix: null };
    const bits = Number(prefix);
    if (!/^\d+$/.test(prefix) || bits < MIN_PREFIX[version] || bits > (version === 4 ? 32 : 128)) return null;
    return { address, type: `ipv${version}` as const, prefix: bits };
  });
  return parsed.every(Boolean) ? (parsed as NonNullable<(typeof parsed)[number]>[]) : null;
}

export const isValidIpList = (list: string) => parse(list) !== null;

/** An empty or unreadable list allows nobody. */
export function isAllowedIp(list: string | null | undefined, ip: string | undefined) {
  const entries = list ? parse(list) : null;
  if (!entries?.length || !ip) return false;
  const address = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  const version = isIP(address);
  if (!version) return false;
  const allowed = new BlockList(); // used here as an allow list
  for (const e of entries) {
    if (e.prefix === null) allowed.addAddress(e.address, e.type);
    else allowed.addSubnet(e.address, e.prefix, e.type);
  }
  return allowed.check(address, version === 4 ? 'ipv4' : 'ipv6');
}
