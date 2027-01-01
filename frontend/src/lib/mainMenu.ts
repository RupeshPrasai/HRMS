export type NavItem =
  | { label: string; icon: string; href: string }
  | { label: string; icon: string; submenu: { label: string; href: string }[] };

// Only People, Agents, Time & Attendance and Administration > Settings are shown for now.
// Other menu items are hidden (not deleted); add them back here when their features are built.
export const NAV_ITEMS: NavItem[] = [
  {
    label: 'People',
    icon: 'users',
    submenu: [
      { label: 'Employees', href: '/hr/people/employees' },
      { label: 'Info', href: '/hr/people/info' },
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
