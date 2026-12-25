'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/authStore';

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
  search: 'M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 110-15 7.5 7.5 0 010 15z',
  bell: 'M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  calendar: 'M3 6h18v15H3zM3 10h18M8 3v4M16 3v4',
  chevronDown: 'M6 9l6 6 6-6',
  chevronRight: 'M9 6l6 6-6 6',
  refresh: 'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7',
  check: 'M5 13l4 4L19 7',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  arrowDown: 'M12 5v14M6 13l6 6 6-6',
};

function Icon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

const CARD = 'bg-white rounded-2xl border border-[#e6e9f2] shadow-[0_1px_2px_rgba(16,24,40,0.04)]';
const BLUE = '#2f54e0';

const NAV_ITEMS = [
  { label: 'Overview', icon: 'home', href: '/dashboard', active: true },
  { label: 'Organization', icon: 'building', href: '/hr/organization' },
  { label: 'People', icon: 'users', href: '/hr/people' },
  { label: 'Workforce', icon: 'briefcase', href: '/hr/workforce' },
  { label: 'Time & Absence', icon: 'clock', href: '/hr/time-absence' },
  { label: 'Payroll', icon: 'wallet', href: '/hr/payroll' },
  { label: 'Talent', icon: 'star', href: '/hr/talent' },
  { label: 'Reports', icon: 'chart', href: '/hr/reports' },
];

const KPI_CARDS = [
  { label: 'Branches', value: '18', change: '+1', up: true, icon: 'building', iconBg: '#e8edff', iconFg: BLUE, line: '#3b5bdb', spark: 'M0 34 L14 30 L28 32 L42 22 L56 26 L70 18 L84 21 L98 12 L120 8' },
  { label: 'Departments', value: '42', change: '+2', up: true, icon: 'users', iconBg: '#efe9ff', iconFg: '#7c4dff', line: '#7c4dff', spark: 'M0 32 L14 30 L28 26 L42 28 L56 22 L70 24 L84 16 L98 18 L120 10' },
  { label: 'Employees', value: '1,248', change: '+48', up: true, icon: 'user', iconBg: '#e3f7ec', iconFg: '#16a34a', line: '#22c55e', spark: 'M0 30 L14 32 L28 26 L42 28 L56 20 L70 22 L84 16 L98 14 L120 8' },
  { label: 'Pending Approvals', value: '12', change: '-3', up: false, icon: 'clock', iconBg: '#fff0e3', iconFg: '#f97316', line: '#f97316', spark: 'M0 26 L14 30 L28 24 L42 28 L56 18 L70 20 L84 14 L98 22 L120 18' },
];

const HEADCOUNT_MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HEADCOUNT_VALUES = [900, 980, 1040, 1100, 1160, 1248];

const DISTRIBUTION = [
  { label: 'Head Office', pct: 32, color: '#2f54e0' },
  { label: 'Kathmandu', pct: 28, color: '#6cc38b' },
  { label: 'Pokhara', pct: 18, color: '#f08a24' },
  { label: 'Chitwan', pct: 12, color: '#6d4fd6' },
  { label: 'Others', pct: 10, color: '#c5cad8' },
];

const PENDING_TASKS = [
  { task: 'Approve Leave Request #LV-2026-4587', initiator: 'Suman Shrestha', date: 'Dec 30, 2026', priority: 'High' },
  { task: 'Review New Hire – Riya Sharma', initiator: 'HR Team', date: 'Dec 30, 2026', priority: 'Medium' },
  { task: 'Approve Performance Cycle', initiator: 'Dipendra Karki', date: 'Dec 29, 2026', priority: 'Medium' },
  { task: 'Confirm Payroll Changes', initiator: 'Finance Team', date: 'Dec 29, 2026', priority: 'Low' },
  { task: 'Update Employee Record', initiator: 'Anita Thapa', date: 'Dec 28, 2026', priority: 'Low' },
];

const PRIORITY_STYLES: Record<string, string> = {
  High: 'bg-[#fde8e8] text-[#e11d48]',
  Medium: 'bg-[#fff6d6] text-[#b7791f]',
  Low: 'bg-[#e3f7ec] text-[#16a34a]',
};

const SYSTEMS = ['Core HR', 'Payroll', 'Time & Attendance', 'Learning', 'Integrations'];

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const router = useRouter();

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isHydrated, isAuthenticated, router]);

  if (!isHydrated || !isAuthenticated || !user) {
    return <div className="text-center pt-20">Loading...</div>;
  }

  const chartW = 620;
  const chartH = 240;
  const plotTop = 16;
  const plotBottom = 210;
  const plotLeft = 56;
  const plotRight = 600;
  const maxVal = 1500;
  const xFor = (i: number) => plotLeft + (i * (plotRight - plotLeft)) / (HEADCOUNT_VALUES.length - 1);
  const yFor = (v: number) => plotBottom - (v / maxVal) * (plotBottom - plotTop);
  const linePath = HEADCOUNT_VALUES.map((v, i) => `${i === 0 ? 'M' : 'L'}${xFor(i)} ${yFor(v)}`).join(' ');
  const areaPath = `${linePath} L${xFor(HEADCOUNT_VALUES.length - 1)} ${plotBottom} L${xFor(0)} ${plotBottom} Z`;

  const donutR = 78;
  const donutC = 2 * Math.PI * donutR;
  let cumulative = 0;

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-[#111a3d]" style={{ fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif" }}>
      {/* Sidebar */}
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
                className={`flex items-center gap-3 h-11 px-4 rounded-xl text-[14px] font-medium transition ${
                  item.active ? 'bg-[#2f54e0] text-white shadow-[0_6px_16px_rgba(47,84,224,0.35)]' : 'text-[#c9cfe8] hover:bg-white/10 hover:text-white'
                }`}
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

      {/* Main */}
      <div className="ml-[232px] min-h-screen flex flex-col">
        {/* Top bar */}
        <header className="h-[72px] bg-white border-b border-[#e6e9f2] flex items-center gap-6 px-8 sticky top-0 z-30">
          <div className="flex items-center gap-2 text-[13px] text-[#5b6485] whitespace-nowrap">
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
            <button className="flex items-center gap-2 h-10 px-3 rounded-xl bg-[#f1f3f9] text-[13px] font-semibold text-[#111a3d]">
              <Icon name="building" className="w-4 h-4 text-[#2f54e0]" />
              Sarwa Technologies
              <Icon name="chevronDown" className="w-4 h-4" />
            </button>
            <span className="h-6 w-px bg-[#e6e9f2]" />
            <button className="p-2 rounded-lg hover:bg-[#f1f3f9]" title="Help">
              <Icon name="help" className="w-5 h-5" />
            </button>
            <button className="relative p-2 rounded-lg hover:bg-[#f1f3f9]" title="Notifications">
              <Icon name="bell" className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#e11d48] text-white text-[10px] font-bold flex items-center justify-center">3</span>
            </button>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2f54e0] to-[#7c4dff] text-white text-[14px] font-bold flex items-center justify-center">
              {user?.email?.charAt(0).toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        <main className="flex-1 px-8 py-6 space-y-6">
          {/* Page header */}
          <div className="flex items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-[13px] text-[#5b6485] mb-2">
                <Icon name="home" className="w-4 h-4" />
                <span className="text-[#c4cad9]">|</span>
                <span>Administration</span>
                <Icon name="chevronRight" className="w-3.5 h-3.5" />
              </div>
              <h1 className="text-[30px] font-extrabold tracking-tight text-[#111a3d]">Administration overview</h1>
              <p className="text-[14px] text-[#5b6485] mt-1">Monitor your organization and manage key HR operations.</p>
            </div>
            <div className="flex items-center gap-3">
              <button className="flex items-center gap-2 h-11 px-4 rounded-xl bg-white border border-[#dde2ee] text-[13px] font-semibold text-[#111a3d] shadow-sm">
                <Icon name="calendar" className="w-4 h-4 text-[#5b6485]" />
                Dec 01, 2026 – Dec 31, 2026
                <Icon name="refresh" className="w-4 h-4 text-[#5b6485]" />
              </button>
              <button className="flex items-center gap-2 h-11 px-5 rounded-xl bg-[#2f54e0] hover:bg-[#2447c9] text-white text-[13px] font-semibold shadow-[0_6px_16px_rgba(47,84,224,0.3)] transition">
                <Icon name="settings" className="w-4 h-4" />
                Configure system
              </button>
            </div>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-4 gap-5">
            {KPI_CARDS.map((card) => (
              <div key={card.label} className={`${CARD} relative overflow-hidden p-5 h-[128px]`}>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: card.iconBg, color: card.iconFg }}>
                    <Icon name={card.icon} className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[28px] font-extrabold leading-none text-[#111a3d]">{card.value}</span>
                      <span className={`flex items-center gap-0.5 text-[12px] font-bold ${card.up ? 'text-[#16a34a]' : 'text-[#e11d48]'}`}>
                        <Icon name={card.up ? 'arrowUp' : 'arrowDown'} className="w-3.5 h-3.5" />
                        {card.change.replace('+', '').replace('-', '')}
                      </span>
                    </div>
                    <p className="text-[13px] text-[#5b6485] mt-2">{card.label}</p>
                  </div>
                </div>
                <svg className="absolute bottom-0 right-0 w-[52%] h-[46px]" viewBox="0 0 120 40" preserveAspectRatio="none">
                  <path d={`${card.spark} L120 40 L0 40 Z`} fill={card.line} fillOpacity={0.1} />
                  <path d={card.spark} fill="none" stroke={card.line} strokeWidth={1.6} strokeLinejoin="round" />
                </svg>
              </div>
            ))}
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-[1.3fr_1fr_1.45fr] gap-5">
            {/* Headcount trend */}
            <div className={`${CARD} p-6`}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-[16px] font-bold text-[#111a3d]">Employee Headcount Trend</h3>
                <button className="text-[13px] font-semibold text-[#2f54e0] flex items-center gap-1">
                  View Details <Icon name="arrowRight" className="w-3.5 h-3.5" />
                </button>
              </div>
              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-[230px]">
                {[0, 300, 600, 900, 1200, 1500].map((tick) => (
                  <g key={tick}>
                    <line x1={plotLeft} x2={plotRight} y1={yFor(tick)} y2={yFor(tick)} stroke="#eceff6" strokeWidth={1} />
                    <text x={plotLeft - 12} y={yFor(tick) + 4} textAnchor="end" fontSize={12} fill="#6b7392">{tick.toLocaleString()}</text>
                  </g>
                ))}
                <defs>
                  <linearGradient id="headcountFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2f54e0" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#2f54e0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#headcountFill)" />
                <path d={linePath} fill="none" stroke="#2f54e0" strokeWidth={2.2} strokeLinejoin="round" />
                {HEADCOUNT_VALUES.map((v, i) => (
                  <circle key={i} cx={xFor(i)} cy={yFor(v)} r={4} fill="#fff" stroke="#2f54e0" strokeWidth={2} />
                ))}
                <g>
                  <rect x={xFor(5) - 34} y={yFor(1248) - 40} width={68} height={26} rx={6} fill="#2f54e0" />
                  <text x={xFor(5)} y={yFor(1248) - 22} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">1,248</text>
                </g>
                {HEADCOUNT_MONTHS.map((m, i) => (
                  <text key={m} x={xFor(i)} y={chartH - 6} textAnchor="middle" fontSize={12} fill="#6b7392">{m}</text>
                ))}
              </svg>
            </div>

            {/* Organization distribution */}
            <div className={`${CARD} p-6`}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-[16px] font-bold text-[#111a3d]">Organization Distribution</h3>
                <button className="text-[13px] font-semibold text-[#2f54e0] flex items-center gap-1">
                  View Details <Icon name="arrowRight" className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-6">
                <svg viewBox="0 0 200 200" className="w-[190px] h-[190px] shrink-0">
                  <g transform="rotate(-90 100 100)">
                    {DISTRIBUTION.map((seg) => {
                      const len = (seg.pct / 100) * donutC;
                      const offset = -cumulative * donutC;
                      cumulative += seg.pct / 100;
                      return (
                        <circle
                          key={seg.label}
                          cx={100}
                          cy={100}
                          r={donutR}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth={24}
                          strokeDasharray={`${len} ${donutC}`}
                          strokeDashoffset={offset}
                        />
                      );
                    })}
                  </g>
                  <text x={100} y={100} textAnchor="middle" fontSize={22} fontWeight={800} fill="#111a3d">1,248</text>
                  <text x={100} y={122} textAnchor="middle" fontSize={13} fill="#5b6485">Total</text>
                </svg>
                <ul className="flex-1 space-y-3">
                  {DISTRIBUTION.map((seg) => (
                    <li key={seg.label} className="flex items-center justify-between text-[13px]">
                      <span className="flex items-center gap-2.5 text-[#111a3d] font-medium">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: seg.color }} />
                        {seg.label}
                      </span>
                      <span className="font-semibold text-[#5b6485]">{seg.pct}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Pending tasks */}
            <div className={`${CARD} p-6`}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-[16px] font-bold text-[#111a3d]">Pending Tasks</h3>
                <button className="text-[13px] font-semibold text-[#2f54e0] flex items-center gap-1">
                  View All <Icon name="arrowRight" className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="rounded-xl overflow-hidden border border-[#eceff6]">
                <div className="grid grid-cols-[2.4fr_1.3fr_1.1fr_0.8fr] gap-3 px-4 py-2.5 bg-[#f4f6fb] text-[12px] font-semibold text-[#5b6485]">
                  <span>Task</span>
                  <span>Initiator</span>
                  <span>Date</span>
                  <span>Priority</span>
                </div>
                {PENDING_TASKS.map((t) => (
                  <div key={t.task} className="grid grid-cols-[2.4fr_1.3fr_1.1fr_0.8fr] gap-3 items-center px-4 py-3 border-t border-[#eceff6] text-[12px] text-[#111a3d]">
                    <span className="font-medium truncate">{t.task}</span>
                    <span className="text-[#5b6485] truncate">{t.initiator}</span>
                    <span className="text-[#5b6485]">{t.date}</span>
                    <span>
                      <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${PRIORITY_STYLES[t.priority]}`}>{t.priority}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom row */}
          <div className="grid grid-cols-[2fr_1fr] gap-5">
            <div className={`${CARD} p-6`}>
              <h3 className="text-[16px] font-bold text-[#111a3d] mb-5">System Health &amp; Integrations</h3>
              <div className="flex items-center gap-8">
                <div className="flex items-center gap-3 pr-8 border-r border-[#eceff6]">
                  <div className="w-11 h-11 rounded-full bg-[#e3f7ec] text-[#16a34a] flex items-center justify-center">
                    <Icon name="check" className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[14px] font-bold text-[#111a3d]">All systems operational</p>
                    <p className="text-[12px] text-[#5b6485] mt-0.5">Last checked: Dec 30, 2026, 10:45 AM</p>
                  </div>
                </div>
                <div className="flex flex-1 justify-between">
                  {SYSTEMS.map((s) => (
                    <div key={s} className="text-center">
                      <div className="flex items-center justify-center gap-2 text-[13px] font-medium text-[#111a3d]">
                        <span className="w-2 h-2 rounded-full bg-[#16a34a]" />
                        {s}
                      </div>
                      <p className="text-[13px] font-semibold text-[#16a34a] mt-1">Healthy</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className={`${CARD} p-6 bg-gradient-to-r from-[#eef2ff] to-[#e4ebff] flex items-center justify-between`}>
              <div>
                <p className="text-[16px] font-bold text-[#111a3d]">Welcome to PeopleOS</p>
                <p className="text-[13px] text-[#5b6485] mt-1">Empower your people. Grow together.</p>
                <button className="mt-3 text-[13px] font-semibold text-[#2f54e0] flex items-center gap-1">
                  Learn more <Icon name="arrowRight" className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="w-16 h-16 rounded-2xl bg-white/70 flex items-center justify-center text-[#2f54e0]">
                <Icon name="users" className="w-8 h-8" />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
