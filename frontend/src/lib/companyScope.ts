'use client';

import { useEffect, useState } from 'react';

export const SELECTED_COMPANY_KEY = 'selectedCompanyId';
export const ALL_COMPANIES = 'all';
export const ORG_PREFIX = 'org:';
export const orgScopeId = (orgId: string) => ORG_PREFIX + orgId;
const CHANGE_EVENT = 'company-selection-changed';

export function setSelectedCompanyId(id: string) {
  localStorage.setItem(SELECTED_COMPANY_KEY, id);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Current top-bar company selection; updates live, also across the /admin/setup iframe. */
export function useSelectedCompanyId(): string {
  const [id, setId] = useState<string>(ALL_COMPANIES);

  useEffect(() => {
    const read = () => setId(localStorage.getItem(SELECTED_COMPANY_KEY) || ALL_COMPANIES);
    read();
    const onStorage = (e: StorageEvent) => {
      if (e.key === SELECTED_COMPANY_KEY || e.key === null) read();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(CHANGE_EVENT, read);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(CHANGE_EVENT, read);
    };
  }, []);

  return id;
}

/** The company with the given id plus all its descendants. */
export function subtreeOf<T extends { id: string; parent_company_id?: string | null }>(
  companies: T[],
  rootId: string
): T[] {
  const byParent = new Map<string, T[]>();
  for (const c of companies) {
    if (c.parent_company_id) {
      byParent.set(c.parent_company_id, [...(byParent.get(c.parent_company_id) || []), c]);
    }
  }
  const result: T[] = [];
  const visit = (id: string) => {
    const node = companies.find((c) => c.id === id);
    if (!node) return;
    result.push(node);
    (byParent.get(id) || []).forEach((child) => visit(child.id));
  };
  visit(rootId);
  return result;
}

/** Companies in tree order, each with its level below the top. */
export function buildRows<T extends { id: string; parent_company_id?: string | null }>(companies: T[]): { company: T; depth: number }[] {
  const ids = new Set(companies.map((c) => c.id));
  const childrenOf = new Map<string, T[]>();
  const roots: T[] = [];

  for (const company of companies) {
    const parentId = company.parent_company_id;
    if (parentId && ids.has(parentId)) {
      childrenOf.set(parentId, [...(childrenOf.get(parentId) || []), company]);
    } else {
      roots.push(company);
    }
  }

  const rows: { company: T; depth: number }[] = [];
  const visit = (company: T, depth: number) => {
    rows.push({ company, depth });
    (childrenOf.get(company.id) || []).forEach((child) => visit(child, depth + 1));
  };
  roots.forEach((root) => visit(root, 0));
  return rows;
}
