'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { applyMode, flipMode, useColorMode } from '@/lib/colorMode';
import { apiClient } from '@/lib/api';
import { SELECTED_COMPANY_KEY, ALL_COMPANIES, ORG_PREFIX, orgScopeId, setSelectedCompanyId } from '@/lib/companyScope';

const ICON_PATHS: Record<string, string> = {
  home: 'M3 10.5L12 3l9 7.5V21h-6v-6H9v6H3z',
  building: 'M4 21V5a1 1 0 011-1h9a1 1 0 011 1v16M15 9h4a1 1 0 011 1v11M3 21h18M8 8h2M8 12h2M8 16h2',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.1 9a3 3 0 115.8 1c0 2-3 3-3 3M12 17h.01',
  search: 'M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 110-15 7.5 7.5 0 010 15z',
  bell: 'M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  chevronDown: 'M6 9l6 6 6-6',
  chevronRight: 'M9 6l6 6-6 6',
  check: 'M5 13l4 4L19 7',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
};

function Icon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

interface CompanyItem {
  id: string;
  name: string;
  code: string;
  parent_company_id?: string | null;
}

interface OrgItem {
  id: string;
  name: string;
  companies?: CompanyItem[];
}

interface CompanyRow {
  company: CompanyItem;
  depth: number;
}


function buildRows(companies: CompanyItem[]): CompanyRow[] {
  const ids = new Set(companies.map((c) => c.id));
  const childrenOf = new Map<string, CompanyItem[]>();
  const roots: CompanyItem[] = [];

  for (const company of companies) {
    const parentId = company.parent_company_id;
    if (parentId && ids.has(parentId)) {
      childrenOf.set(parentId, [...(childrenOf.get(parentId) || []), company]);
    } else {
      roots.push(company);
    }
  }

  const rows: CompanyRow[] = [];
  const visit = (company: CompanyItem, depth: number) => {
    rows.push({ company, depth });
    (childrenOf.get(company.id) || []).forEach((child) => visit(child, depth + 1));
  };
  roots.forEach((root) => visit(root, 0));
  return rows;
}

export function TopBar() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const mode = useColorMode();
  const signOut = async () => {
    await logout();
    window.location.href = '/auth/login';
  };
  const [organizations, setOrganizations] = useState<OrgItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>(ALL_COMPANIES);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadCompanies = () =>
    apiClient
      .getOrganizations()
      .then((res) => {
        const list: OrgItem[] = res.data;
        setOrganizations(list);
        // A remembered company that no longer exists (deleted, or another database) is forgotten:
        // the bar would show "All Companies" while pages still sent the old id.
        const stored = localStorage.getItem(SELECTED_COMPANY_KEY);
        const known = list.some((o) => orgScopeId(o.id) === stored || (o.companies || []).some((c) => c.id === stored));
        if (stored && stored !== ALL_COMPANIES && !known) {
          setSelectedId(ALL_COMPANIES);
          setSelectedCompanyId(ALL_COMPANIES);
        }
      })
      .catch((err) => console.error('Failed to load companies', err));

  useEffect(() => {
    const stored = localStorage.getItem(SELECTED_COMPANY_KEY);
    if (stored) setSelectedId(stored);
    loadCompanies();
  }, []);

  useEffect(() => {
    if (open) loadCompanies();
  }, [open]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const groups = useMemo(
    () =>
      organizations
        .map((org) => ({ org, rows: buildRows(org.companies || []) })),
    [organizations]
  );

  const selectedName = useMemo(() => {
    if (selectedId === ALL_COMPANIES) return 'All Companies';
    if (selectedId.startsWith(ORG_PREFIX)) {
      const org = organizations.find((o) => orgScopeId(o.id) === selectedId);
      if (org) return org.name;
    }
    for (const group of groups) {
      const match = group.rows.find((row) => row.company.id === selectedId);
      if (match) return match.company.name;
    }
    return 'All Companies';
  }, [groups, organizations, selectedId]);

  const select = (id: string) => {
    setSelectedId(id);
    setSelectedCompanyId(id);
    setOpen(false);
  };

  return (
    <header className="app-topbar h-[72px] bg-white border-b border-[#e6e9f2] flex items-center gap-6 px-8 sticky top-0 z-30">
      <div className="app-topbar-text flex items-center gap-2 text-[13px] text-[#5b6485] whitespace-nowrap">
        <Icon name="home" className="w-4 h-4" />
        <span className="text-[#c4cad9]">|</span>
        <span>Administration</span>
        <Icon name="chevronRight" className="w-3.5 h-3.5" />
      </div>

      <div className="flex-1 max-w-[640px] mx-auto">
        <div className="relative">
          <Icon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#8a92ad]" />
          <input
            type="text"
            placeholder="Search for employees, departments, or anything...  (Ctrl + K)"
            className="w-full h-10 pl-11 pr-4 rounded-full bg-[#f1f3f9] text-[13px] text-[#111a3d] placeholder-[#8a92ad] focus:outline-none focus:ring-2 focus:ring-[#2f54e0]/30"
          />
        </div>
      </div>

      <div className="flex items-center gap-4 text-[#5b6485]">
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setOpen(!open)}
            className="flex items-center gap-2 h-10 px-3 rounded-xl bg-[#f1f3f9] text-[13px] font-semibold text-[#111a3d]"
          >
            <Icon name="building" className="w-4 h-4 text-[#2f54e0]" />
            <span className="max-w-[180px] truncate">{selectedName}</span>
            <Icon name="chevronDown" className="w-4 h-4" />
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-72 max-h-96 overflow-y-auto bg-white border border-[#e6e9f2] rounded-xl shadow-lg py-2 z-50">
              <button
                onClick={() => select(ALL_COMPANIES)}
                className="w-full flex items-center justify-between px-4 py-2 text-[13px] text-left text-[#111a3d] hover:bg-[#f1f3f9]"
              >
                <span className="font-semibold">All Companies</span>
                {selectedId === ALL_COMPANIES && <Icon name="check" className="w-4 h-4 text-[#2f54e0]" />}
              </button>

              {groups.every((g) => g.rows.length === 0) && (
                <p className="px-4 py-2 text-[12px] text-[#8a92ad]">No companies found</p>
              )}

              {groups.map(({ org, rows }) => (
                <div key={org.id} className="mt-1 border-t border-[#eef0f6] pt-1">
                  <button
                    onClick={() => select(orgScopeId(org.id))}
                    className="w-full flex items-center justify-between gap-2 px-4 py-2 text-[12px] font-bold uppercase tracking-wide text-left text-[#111a3d] hover:bg-[#f1f3f9]"
                  >
                    <span className="truncate">{org.name}</span>
                    {selectedId === orgScopeId(org.id) && <Icon name="check" className="w-4 h-4 text-[#2f54e0] shrink-0" />}
                  </button>
                  {rows.length === 0 && (
                    <p className="px-4 py-1 text-[12px] italic text-[#8a92ad]">No companies yet</p>
                  )}
                  {rows.map(({ company, depth }) => (
                    <button
                      key={company.id}
                      onClick={() => select(company.id)}
                      className="w-full flex items-center justify-between gap-2 py-2 pr-4 text-[13px] text-left text-[#111a3d] hover:bg-[#f1f3f9]"
                      style={{ paddingLeft: `${16 + depth * 16}px` }}
                    >
                      <span className="truncate">
                        {depth > 0 && <span className="text-[#c4cad9] mr-1">↳</span>}
                        {company.name}
                      </span>
                      {selectedId === company.id && <Icon name="check" className="w-4 h-4 text-[#2f54e0] shrink-0" />}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <span className="h-6 w-px bg-[#e6e9f2]" />
        <button
          type="button"
          onClick={() => applyMode(flipMode(mode))}
          className="app-topbar-text app-topbar-icon p-2 rounded-lg hover:bg-[#f1f3f9]"
          title={mode.endsWith('dark') ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label={mode.endsWith('dark') ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          <Icon name={mode.endsWith('dark') ? 'sun' : 'moon'} className="w-5 h-5" />
        </button>
        <button className="app-topbar-text app-topbar-icon p-2 rounded-lg hover:bg-[#f1f3f9]" title="Help">
          <Icon name="help" className="w-5 h-5" />
        </button>
        <button className="app-topbar-text app-topbar-icon relative p-2 rounded-lg hover:bg-[#f1f3f9]" title="Notifications">
          <Icon name="bell" className="w-5 h-5" />
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#e11d48] text-white text-[10px] font-bold flex items-center justify-center">3</span>
        </button>
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2f54e0] to-[#7c4dff] text-white text-[14px] font-bold flex items-center justify-center">
          {user?.email?.charAt(0).toUpperCase() || 'A'}
        </div>
        <button
          onClick={signOut}
          className="app-topbar-text px-3 h-9 rounded-lg text-[13px] font-semibold whitespace-nowrap hover:bg-[#f1f3f9]"
          title={user ? `Signed in as ${user.username}` : undefined}
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
