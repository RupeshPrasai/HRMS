'use client';

import Link from 'next/link';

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

const NAV_ITEMS = [
  { label: 'Overview', icon: 'home', href: '/dashboard' },
  { label: 'Organization', icon: 'building', href: '/hr/organization' },
  { label: 'People', icon: 'users', href: '/hr/people' },
  { label: 'Workforce', icon: 'briefcase', href: '/hr/workforce' },
  { label: 'Time & Absence', icon: 'clock', href: '/hr/time-absence' },
  { label: 'Payroll', icon: 'wallet', href: '/hr/payroll' },
  { label: 'Talent', icon: 'star', href: '/hr/talent' },
  { label: 'Reports', icon: 'chart', href: '/hr/reports' },
];

export function DashboardSidebar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-[232px] bg-gradient-to-b from-[#18235c] to-[#121a48] text-white flex flex-col z-40">
      <div className="flex items-center gap-3 px-6 h-[72px] border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-[#2f54e0] flex items-center justify-center">
          <Icon name="chart" className="w-5 h-5 text-white" />
        </div>
        <span className="text-[19px] font-bold tracking-tight">PeopleOS</span>
      </div>

      <nav className="px-3 pt-5 space-y-1 flex-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <Link key={item.label} href={item.href}>
            <div
              className={`flex items-center gap-3 h-11 px-4 rounded-xl text-[14px] font-medium transition text-[#c9cfe8] hover:bg-white/10 hover:text-white`}
            >
              <Icon name={item.icon} className="w-[18px] h-[18px]" />
              <span>{item.label}</span>
            </div>
          </Link>
        ))}

        <div className="pt-1">
          <div className="flex items-center justify-between h-11 px-4 rounded-xl bg-white/10 text-white text-[14px] font-medium">
            <span className="flex items-center gap-3">
              <Icon name="settings" className="w-[18px] h-[18px]" />
              Administration
            </span>
            <Icon name="chevronDown" className="w-4 h-4 text-[#c9cfe8]" />
          </div>
          <div className="mt-1 space-y-1 pl-6">
            <Link href="/admin/setup">
              <div className="flex items-center gap-3 h-10 px-4 rounded-xl text-[13px] text-[#c9cfe8] hover:bg-white/10 hover:text-white">
                <Icon name="settings" className="w-4 h-4" />
                Settings
              </div>
            </Link>
            <Link href="/help">
              <div className="flex items-center gap-3 h-10 px-4 rounded-xl text-[13px] text-[#c9cfe8] hover:bg-white/10 hover:text-white">
                <Icon name="help" className="w-4 h-4" />
                Help &amp; Support
              </div>
            </Link>
          </div>
        </div>
      </nav>
    </aside>
  );
}
