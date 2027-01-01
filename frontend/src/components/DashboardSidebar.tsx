'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useChosenIcons } from '@/lib/stepIcons';
import { useDirectorySettings } from '@/lib/directory';
import { can, useAuthStore } from '@/stores/authStore';

const ICON_PATHS: Record<string, string> = {
  home: 'M3 10.5L12 3l9 7.5V21h-6v-6H9v6H3z',
  building: 'M4 21V5a1 1 0 011-1h9a1 1 0 011 1v16M15 9h4a1 1 0 011 1v11M3 21h18M8 8h2M8 12h2M8 16h2',
  users: 'M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 19v-1a4 4 0 00-3-3.87M16 4.13a3.5 3.5 0 010 6.74',
  user: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21v-1a6 6 0 0116 0v1',
  briefcase: 'M3 7h18v12H3zM9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 12h18',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  wallet: 'M3 7a2 2 0 012-2h13v4M3 7v11a2 2 0 002 2h14V9H5a2 2 0 01-2-2zM16 14h.01',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.1 9a3 3 0 115.8 1c0 2-3 3-3 3M12 17h.01',
  bot: 'M5 9h14v10H5zM12 9V5M9 13h.01M15 13h.01M9 16h6M2 13v3M22 13v3',
  chevronDown: 'M6 9l6 6 6-6',
  chevronRight: 'M9 6l6 6-6 6',
};

function Icon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

/** The chosen emoji for a menu entry, nothing for "None", otherwise the line drawing. */
function MenuIcon({ label, name, className }: { label: string; name?: string; className?: string }) {
  const chosen = useChosenIcons()(`main:${label}`);
  if (chosen === undefined) return name ? <Icon name={name} className={className} /> : null;
  return chosen ? <span aria-hidden className="leading-none">{chosen}</span> : null;
}

type NavItem =
  | { label: string; icon: string; href: string }
  | { label: string; icon: string; submenu: { label: string; href: string }[] };

// Only People, Agents, Time & Attendance and Administration > Settings are shown for now.
// Other menu items are hidden (not deleted); add them back here when their features are built.
const NAV_ITEMS: NavItem[] = [
  {
    label: 'People',
    icon: 'users',
    submenu: [
      { label: 'Employees', href: '/hr/people/employees' },
    ],
  },
  {
    label: 'Agents',
    icon: 'bot',
    submenu: [
      { label: 'All Agents', href: '/agents' },
      { label: 'Add Agent', href: '/agents/new' },
    ],
  },
  {
    label: 'Time & Attendance',
    icon: 'clock',
    submenu: [
      { label: 'Daily attendance', href: '/hr/time-attendance/daily' },
      { label: 'Monthly report', href: '/hr/time-attendance/monthly' },
      { label: 'Shift templates', href: '/hr/time-attendance/templates' },
      { label: 'Assign shifts', href: '/hr/time-attendance/assign' },
      { label: 'Rotations', href: '/hr/time-attendance/rotations' },
    ],
  },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { settings: directory } = useDirectorySettings();
  // Company Directory is listed only for those the directory settings allow.
  const navItems = NAV_ITEMS.map((item) =>
    item.label === 'People' && 'submenu' in item && (directory?.canViewDirectory || directory?.canViewOrgChart)
      ? { ...item, submenu: [...item.submenu, { label: 'Company Directory', href: '/hr/people/directory' }] }
      : item
  );

  const user = useAuthStore((state) => state.user);
  // Hiding the item is convenience only; the API enforces access.
  const items = navItems.filter((item) => item.label !== 'Time & Attendance' || can(user, 'ATTENDANCE:READ'));

  // Which menu section a page belongs to. Only one section is open at a time.
  const sectionOf = (path: string) =>
    path.startsWith('/hr/people') ? 'People' : path.startsWith('/agents') ? 'Agents' : path.startsWith('/hr/time-attendance') ? 'Time & Attendance' : path.startsWith('/settings') || path.startsWith('/hr/organization/') || path.startsWith('/help') ? 'Administration' : null;

  const [openMenu, setOpenMenu] = useState<string | null>(() => sectionOf(pathname));

  // Opening the section of the page you visit keeps its item visible; other sections close.
  useEffect(() => {
    const section = sectionOf(pathname);
    if (section) setOpenMenu(section);
  }, [pathname]);

  // Accordion: opening one section closes the others.
  const toggleMenu = (label: string) => setOpenMenu((prev) => (prev === label ? null : label));

  const isActive = (href: string) => pathname === href || (href !== '/agents' && pathname.startsWith(`${href}/`));
  const tone = (active: boolean) =>
    active
      ? 'bg-[rgb(var(--h-fg)/0.18)] text-[rgb(var(--h-fg))]'
      : 'text-[rgb(var(--h-fg)/0.8)] hover:bg-[rgb(var(--h-fg)/0.1)] hover:text-[rgb(var(--h-fg))]';

  return (
    <aside className="app-sidebar fixed left-0 top-0 h-screen w-[256px] bg-gradient-to-b from-[rgb(var(--h-from))] to-[rgb(var(--h-to))] text-[rgb(var(--h-fg))] flex flex-col z-40">
      <div className="flex items-center gap-3 px-6 h-[72px] border-b border-[rgb(var(--h-fg)/0.12)]">
        <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
          <Icon name="chart" className="w-5 h-5 text-white" />
        </div>
        <span className="text-[19px] font-bold tracking-tight">PeopleOS</span>
      </div>

      <nav className="px-3 pt-5 space-y-1 flex-1 overflow-y-auto">
        {items.map((item) => {
          const hasSubmenu = 'submenu' in item;
          const isExpanded = openMenu === item.label;

          if (hasSubmenu) {
            return (
              <div key={item.label}>
                <button
                  onClick={() => toggleMenu(item.label)}
                  className="w-full flex items-center justify-between gap-3 h-11 px-4 rounded-xl text-[14px] font-medium transition text-[rgb(var(--h-fg)/0.8)] hover:bg-[rgb(var(--h-fg)/0.1)] hover:text-[rgb(var(--h-fg))]"
                >
                  <span className="flex items-center gap-3">
                    <MenuIcon label={item.label} name={item.icon} className="w-[18px] h-[18px]" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </span>
                  <Icon name={isExpanded ? 'chevronDown' : 'chevronRight'} className="w-4 h-4" />
                </button>
                {isExpanded && (
                  <div className="mt-1 space-y-1 pl-6">
                    {item.submenu.map((sub) => (
                      <Link key={sub.label} href={sub.href}>
                        <div className={`flex items-center gap-3 h-10 px-4 rounded-xl text-[13px] transition ${tone(isActive(sub.href))}`}>
                          <MenuIcon label={sub.label} />
                          <span>{sub.label}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link key={item.label} href={item.href}>
              <div
                className={`flex items-center gap-3 h-11 px-4 rounded-xl text-[14px] font-medium transition ${tone(isActive(item.href))}`}
              >
                <MenuIcon label={item.label} name={item.icon} className="w-[18px] h-[18px]" />
                <span className="whitespace-nowrap">{item.label}</span>
              </div>
            </Link>
          );
        })}

        <div className="pt-1">
          <button
            onClick={() => toggleMenu('Administration')}
            className="w-full flex items-center justify-between h-11 px-4 rounded-xl text-[14px] font-medium transition text-[rgb(var(--h-fg)/0.8)] hover:bg-[rgb(var(--h-fg)/0.1)] hover:text-[rgb(var(--h-fg))]"
          >
            <span className="flex items-center gap-3">
              <MenuIcon label="Administration" name="settings" className="w-[18px] h-[18px]" />
              Administration
            </span>
            <Icon name={(openMenu === 'Administration') ? 'chevronDown' : 'chevronRight'} className="w-4 h-4" />
          </button>
          {(openMenu === 'Administration') && (
            <div className="mt-1 space-y-1 pl-6">
              <Link href="/settings">
                <div className={`flex items-center gap-3 h-10 px-4 rounded-xl text-[13px] transition ${tone(isActive('/settings') || pathname.startsWith('/hr/organization/'))}`}>
                  <MenuIcon label="Settings" name="settings" className="w-4 h-4" />
                  Settings
                </div>
              </Link>
            </div>
          )}
        </div>
      </nav>
    </aside>
  );
}
