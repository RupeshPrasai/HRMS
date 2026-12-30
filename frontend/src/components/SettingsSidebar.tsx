'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { can, useAuthStore } from '@/stores/authStore';
import { useMenuIcons } from '@/lib/menuIcons';

interface SettingsMenuItem {
  label: string;
  icon: string;
  href?: string;
  submenu?: {
    label: string;
    href: string;
  }[];
}

const allSettingsMenu: SettingsMenuItem[] = [
  {
    label: 'Account',
    icon: '👤',
    submenu: [
      { label: 'Account Info', href: '/settings/account/info' },
      { label: 'Billing', href: '/settings/account/billing' },
      { label: 'ACA Settings', href: '/settings/account/aca' },
      { label: 'iCalendar Feeds', href: '/settings/account/calendar-feeds' },
      { label: 'Import Hours', href: '/settings/account/import-hours' },
      { label: '2-Step Login', href: '/settings/account/2fa' },
      { label: 'API Management', href: '/settings/account/api' },
    ],
  },
  {
    label: 'Access Levels',
    icon: '🔑',
    href: '/settings/access/levels',
  },
  {
    label: 'Employee Fields',
    icon: '📋',
    href: '/settings/employee-fields',
  },
  {
    label: 'Approvals',
    icon: '✓',
    href: '/settings/approvals',
  },
  {
    label: 'Apps',
    icon: '📱',
    submenu: [
      { label: 'Connected Apps', href: '/settings/apps/connected' },
      { label: 'App Permissions', href: '/settings/apps/permissions' },
      { label: 'API Keys', href: '/settings/apps/api-keys' },
    ],
  },
  {
    label: 'Benefits',
    icon: '💰',
    submenu: [
      { label: 'Benefits Plans', href: '/settings/benefits/plans' },
      { label: 'Benefits Enrollment', href: '/settings/benefits/enrollment' },
      { label: 'Benefits Administration', href: '/settings/benefits/admin' },
    ],
  },
  {
    label: 'Company Directory',
    icon: '📞',
    submenu: [
      { label: 'Directory Settings', href: '/settings/directory/settings' },
      { label: 'Visibility Rules', href: '/settings/directory/visibility' },
    ],
  },
  {
    label: 'Email Alerts',
    icon: '📧',
    href: '/settings/email-alerts',
  },
  {
    label: 'Employee Satisfaction',
    icon: '😊',
    submenu: [
      { label: 'Survey Settings', href: '/settings/satisfaction/surveys' },
      { label: 'Feedback Forms', href: '/settings/satisfaction/feedback' },
    ],
  },
  {
    label: 'Employee Wellbeing',
    icon: '❤️',
    submenu: [
      { label: 'Wellbeing Programs', href: '/settings/wellbeing/programs' },
      { label: 'Wellness Resources', href: '/settings/wellbeing/resources' },
    ],
  },
  {
    label: 'Hiring',
    icon: '🎯',
    submenu: [
      { label: 'Job Postings', href: '/settings/hiring/jobs' },
      { label: 'Application Settings', href: '/settings/hiring/applications' },
      { label: 'Interview Process', href: '/settings/hiring/interviews' },
      { label: 'Offer Templates', href: '/settings/hiring/offers' },
    ],
  },
  {
    label: 'Holidays',
    icon: '🎉',
    submenu: [
      { label: 'Holiday Calendar', href: '/settings/holidays/calendar' },
      { label: 'Holiday Rules', href: '/settings/holidays/rules' },
    ],
  },
  {
    label: 'Logo & Colors',
    icon: '🎨',
    submenu: [
      { label: 'Company Branding', href: '/settings/branding/logo' },
      { label: 'Theme Colors', href: '/settings/branding/colors' },
      { label: 'Email Templates', href: '/settings/branding/email-templates' },
    ],
  },
  {
    label: 'Offboarding',
    icon: '👋',
    submenu: [
      { label: 'Offboarding Checklists', href: '/settings/offboarding/checklists' },
      { label: 'Exit Interviews', href: '/settings/offboarding/exit-interviews' },
      { label: 'Knowledge Transfer', href: '/settings/offboarding/knowledge-transfer' },
    ],
  },
  {
    label: 'Onboarding',
    icon: '🚀',
    submenu: [
      { label: 'Onboarding Tasks', href: '/settings/onboarding/tasks' },
      { label: 'Welcome Email', href: '/settings/onboarding/welcome' },
      { label: 'Orientation Schedule', href: '/settings/onboarding/orientation' },
    ],
  },
  {
    label: 'Payroll',
    icon: '💵',
    submenu: [
      { label: 'Pay Schedules', href: '/settings/payroll/schedules' },
      { label: 'Payroll Settings', href: '/settings/payroll/settings' },
      { label: 'Tax Settings', href: '/settings/payroll/taxes' },
      { label: 'Deductions', href: '/settings/payroll/deductions' },
    ],
  },
  {
    label: 'Organization',
    icon: '🏢',
    submenu: [
      { label: 'Company Info', href: '/settings/organization/company' },
      { label: 'Company Hierarchy', href: '/settings/organization/company-hierarchy' },
      { label: 'Fiscal Year', href: '/settings/organization/fiscal-year' },
      { label: 'Locations', href: '/settings/organization/locations' },
      { label: 'Cost Centers', href: '/settings/organization/cost-centers' },
      { label: 'Business Units', href: '/settings/organization/business-units' },
      { label: 'Divisions', href: '/settings/organization/divisions' },
      { label: 'Departments', href: '/settings/organization/departments' },
      { label: 'Job Families', href: '/settings/organization/job-families' },
      { label: 'Job Profile', href: '/settings/organization/job-profile' },
      { label: 'Skills', href: '/settings/organization/skills' },
    ],
  },
  {
    label: 'Access Level',
    icon: '🔐',
    href: '/settings/access-level',
  },
  {
    label: 'Time Off',
    icon: '🏖️',
    href: '/settings/timeoff',
  },
  {
    label: 'Time & Attendance',
    icon: '⏱️',
    href: '/settings/time-attendance',
  },
  {
    label: 'Appearance',
    icon: '🎨',
    submenu: [
      { label: 'Button & Header Color', href: '/settings/appearance' },
      { label: 'Form Field Style', href: '/settings/appearance/text-box' },
      { label: 'Edit & Delete Buttons', href: '/settings/appearance/actions' },
      { label: 'Employee Photo Style', href: '/settings/appearance/photo' },
      { label: 'Icons', href: '/settings/appearance/icons' },
    ],
  },
];

// Only these groups are shown for now. Other groups are kept in allSettingsMenu;
// add their labels here to show them again.
const VISIBLE_GROUPS = ['Organization', 'Access Level', 'Time Off', 'Time & Attendance', 'Appearance'];
const settingsMenu = allSettingsMenu.filter((item) => VISIBLE_GROUPS.includes(item.label));

export default function SettingsSidebar() {
  const pathname = usePathname();
  const menuIcon = useMenuIcons();
  const user = useAuthStore((state) => state.user);
  // Hiding links is convenience only; the API enforces access.
  const adminLinks = [
    ...(can(user, 'USER:READ') ? [{ label: 'Users & Roles', href: '/settings/users' }] : []),
    ...(user?.roles?.includes('Admin') ? [{ label: 'Audit Log', href: '/settings/audit' }] : []),
  ];
  // Time & Attendance is shown only to people with the ATTENDANCE permission (the API enforces it too).
  const visibleSettings = settingsMenu.filter((item) => item.label !== 'Time & Attendance' || can(user, 'ATTENDANCE:READ'));
  const menu: SettingsMenuItem[] = adminLinks.length
    ? [...visibleSettings, { label: 'Administration', icon: '🛡️', submenu: adminLinks }]
    : visibleSettings;
  const [expandedSection, setExpandedSection] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    const sections: { [key: string]: boolean } = {};
    settingsMenu.forEach((item) => {
      if (item.submenu?.some((sub) => pathname.includes(sub.href))) {
        sections[item.label] = true;
      }
    });
    if (['/settings/users', '/settings/audit'].includes(pathname)) sections.Administration = true;
    setExpandedSection(sections);
  }, [pathname]);

  return (
    <aside className="app-side-menu w-72 bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900 overflow-y-auto fixed h-full shadow-lg border-r border-slate-200">
      <div className="px-6 py-6 border-b border-slate-200 bg-white">
        <h2 className="text-base font-semibold flex items-center gap-2 text-slate-900">
          <span className="text-lg">⚙️</span>Settings
        </h2>
      </div>

      <nav className="px-3 py-4 space-y-1">
        {menu.map((item, index) => (
          <div key={item.label}>
            {item.href && !item.submenu ? (
              <Link href={item.href}>
                <div
                  className={`px-4 py-2.5 rounded-md font-medium flex items-center gap-3 transition mb-0.5 text-sm ${
                    pathname === item.href
                      ? 'bg-indigo-50 header-text border-l-4 border-indigo-600 pl-3'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  <span className="text-base empty:hidden">{menuIcon(item.label)}</span>
                  <span className="flex-1">{item.label}</span>
                </div>
              </Link>
            ) : (
              <>
                <button
                  onClick={() => {
                    setExpandedSection((prev) => ({
                      ...prev,
                      [item.label]: !prev[item.label],
                    }));
                  }}
                  className={`w-full text-left px-4 py-2.5 rounded-md font-medium flex items-center gap-3 transition mb-0.5 text-sm ${
                    expandedSection[item.label] || pathname.includes(`/${item.label.toLowerCase().replace(/\s+/g, '-')}`)
                      ? 'bg-slate-200 text-slate-900'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-150'
                  }`}
                >
                  <span className="text-base empty:hidden">{menuIcon(item.label)}</span>
                  <span className="flex-1">{item.label}</span>
                  {item.submenu && (
                    <span className={`ml-auto text-xs transition transform ${expandedSection[item.label] ? 'rotate-180' : ''}`}>
                      ▼
                    </span>
                  )}
                </button>

                {item.submenu && expandedSection[item.label] && (
                  <div className="space-y-0.5 ml-2 pb-2 border-l border-slate-300 pl-3 my-1">
                    {item.submenu.map((sub) => (
                      <Link key={sub.href} href={sub.href}>
                        <div
                          className={`px-3 py-2 rounded-md text-xs font-medium transition ${
                            pathname === sub.href
                              ? 'bg-indigo-50 header-text border-l-2 border-indigo-600 pl-2'
                              : 'text-slate-600 hover:text-slate-800 hover:bg-slate-150'
                          }`}
                        >
                          <span aria-hidden className="mr-2 empty:hidden">{menuIcon(sub.href)}</span>
                          {sub.label}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}

            {index === 0 && (
              <div className="border-t border-slate-300 my-2"></div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}
