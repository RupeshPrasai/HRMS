export type CompanyNode = { id: string; parent_company_id: string | null };

/** A company and all its subsidiaries (any depth). */
export function subtreeIds(companies: CompanyNode[], rootId: string): string[] {
  const ids = [rootId];
  for (let i = 0; i < ids.length; i++) {
    for (const c of companies) {
      if (c.parent_company_id === ids[i] && !ids.includes(c.id)) ids.push(c.id);
    }
  }
  return ids;
}

/** A company and all its ancestors (parent, grandparent, ...). */
export function ancestorIds(companies: CompanyNode[], companyId: string): string[] {
  const byId = new Map(companies.map((c) => [c.id, c]));
  const ids: string[] = [];
  let cur: string | null | undefined = companyId;
  while (cur && byId.has(cur) && !ids.includes(cur)) {
    ids.push(cur);
    cur = byId.get(cur)!.parent_company_id;
  }
  return ids;
}

/**
 * Companies whose records are visible to users of `companyId`:
 * an item owned by company X is visible to X and X's subsidiaries, so the
 * viewer sees records owned by itself and by every ancestor — never by a
 * subsidiary or a sibling.
 */
export const visibleOwnerIds = ancestorIds;
