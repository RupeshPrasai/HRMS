'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMenuIcons } from '@/lib/menuIcons';
import { can, useAuthStore } from '@/stores/authStore';

const ALL_SETUP_CATEGORIES = [
  {
    id: 'account',
    title: 'Account',
    icon: '👤',
    description: 'Manage account information, billing, and API settings.',
    color: 'bg-blue-50 border-blue-200',
    links: [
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
    id: 'access-levels',
    title: 'Access Levels',
    icon: '🔑',
    description: 'Configure user access levels and permissions.',
    color: 'bg-red-50 border-red-200',
    links: [
      { label: 'Access Levels', href: '/settings/access/levels' },
    ],
  },
  {
    id: 'employee-fields',
    title: 'Employee Fields',
    icon: '📋',
    description: 'Customize employee record fields.',
    color: 'bg-purple-50 border-purple-200',
    links: [
      { label: 'Employee Fields', href: '/settings/employee-fields' },
    ],
  },
  {
    id: 'approvals',
    title: 'Approvals',
    icon: '✓',
    description: 'Configure approval workflows and rules.',
    color: 'bg-green-50 border-green-200',
    links: [
      { label: 'Approval Rules', href: '/settings/approvals' },
    ],
  },
  {
    id: 'apps',
    title: 'Apps',
    icon: '📱',
    description: 'Manage connected applications and integrations.',
    color: 'bg-blue-50 border-blue-200',
    links: [
      { label: 'Connected Apps', href: '/settings/apps/connected' },
      { label: 'App Permissions', href: '/settings/apps/permissions' },
      { label: 'API Keys', href: '/settings/apps/api-keys' },
    ],
  },
  {
    id: 'benefits',
    title: 'Benefits',
    icon: '💰',
    description: 'Manage employee benefits and enrollment.',
    color: 'bg-green-50 border-green-200',
    links: [
      { label: 'Benefits Plans', href: '/settings/benefits/plans' },
      { label: 'Enrollment', href: '/settings/benefits/enrollment' },
      { label: 'Administration', href: '/settings/benefits/admin' },
    ],
  },
  {
    id: 'email-alerts',
    title: 'Email Alerts',
    icon: '📧',
    description: 'Configure automated email notifications.',
    color: 'bg-yellow-50 border-yellow-200',
    links: [
      { label: 'Email Alerts', href: '/settings/email-alerts' },
    ],
  },
  {
    id: 'satisfaction',
    title: 'Employee Satisfaction',
    icon: '😊',
    description: 'Manage employee feedback and surveys.',
    color: 'bg-pink-50 border-pink-200',
    links: [
      { label: 'Surveys', href: '/settings/satisfaction/surveys' },
      { label: 'Feedback Forms', href: '/settings/satisfaction/feedback' },
    ],
  },
  {
    id: 'wellbeing',
    title: 'Employee Wellbeing',
    icon: '❤️',
    description: 'Manage wellness programs and resources.',
    color: 'bg-red-50 border-red-200',
    links: [
      { label: 'Wellbeing Programs', href: '/settings/wellbeing/programs' },
      { label: 'Wellness Resources', href: '/settings/wellbeing/resources' },
    ],
  },
  {
    id: 'hiring',
    title: 'Hiring',
    icon: '🎯',
    description: 'Manage job postings and recruitment.',
    color: 'bg-blue-50 border-blue-200',
    links: [
      { label: 'Job Postings', href: '/settings/hiring/jobs' },
      { label: 'Application Settings', href: '/settings/hiring/applications' },
      { label: 'Interview Process', href: '/settings/hiring/interviews' },
      { label: 'Offer Templates', href: '/settings/hiring/offers' },
    ],
  },
  {
    id: 'holidays',
    title: 'Holidays',
    icon: '🎉',
    description: 'Manage company holidays and schedules.',
    flat: true,
    color: 'bg-orange-50 border-orange-200',
    links: [
      { label: 'Holiday Calendar', href: '/settings/holidays/calendar' },
    ],
  },
  {
    id: 'branding',
    title: 'Logo & Colors',
    icon: '🎨',
    description: 'Customize company branding and appearance.',
    color: 'bg-purple-50 border-purple-200',
    links: [
      { label: 'Company Logo', href: '/settings/branding/logo' },
      { label: 'Theme Colors', href: '/settings/branding/colors' },
      { label: 'Email Templates', href: '/settings/branding/email-templates' },
    ],
  },
  {
    id: 'offboarding',
    title: 'Offboarding',
    icon: '👋',
    description: 'Configure employee exit procedures.',
    color: 'bg-gray-50 border-gray-200',
    links: [
      { label: 'Offboarding Checklists', href: '/settings/offboarding/checklists' },
      { label: 'Exit Interviews', href: '/settings/offboarding/exit-interviews' },
      { label: 'Knowledge Transfer', href: '/settings/offboarding/knowledge-transfer' },
    ],
  },
  {
    id: 'onboarding',
    title: 'Onboarding',
    icon: '🚀',
    description: 'Manage new employee onboarding process.',
    color: 'bg-green-50 border-green-200',
    links: [
      { label: 'Onboarding Tasks', href: '/settings/onboarding/tasks' },
      { label: 'Welcome Email', href: '/settings/onboarding/welcome' },
      { label: 'Orientation Schedule', href: '/settings/onboarding/orientation' },
    ],
  },
  {
    id: 'payroll',
    title: 'Payroll',
    icon: '💵',
    description: 'Configure payroll processing and compensation.',
    color: 'bg-green-50 border-green-200',
    links: [
      { label: 'Pay Schedules', href: '/settings/payroll/schedules' },
      { label: 'Payroll Settings', href: '/settings/payroll/settings' },
      { label: 'Tax Settings', href: '/settings/payroll/taxes' },
      { label: 'Deductions', href: '/settings/payroll/deductions' },
    ],
  },
  {
    id: 'org-structure',
    title: 'Organization',
    icon: '🏢',
    description: 'Manage companies, divisions, branches and departments.',
    color: 'bg-blue-50 border-blue-200',
    links: [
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
    id: 'access-level',
    title: 'Access Level',
    icon: '🔐',
    description: 'Create employee, manager and custom access levels.',
    color: 'bg-indigo-50 border-indigo-200',
    flat: true,
    links: [
      { label: 'Access Level', href: '/settings/access-level' },
    ],
  },
  {
    id: 'company-directory',
    title: 'Company Directory',
    icon: '📞',
    description: 'Configure employee directory and visibility.',
    color: 'bg-blue-50 border-blue-200',
    flat: true,
    links: [
      { label: 'Company Directory', href: '/settings/directory/settings' },
    ],
  },
  {
    id: 'timeoff',
    title: 'Time Off',
    icon: '🏖️',
    description: 'Manage leave types, policies and accrual.',
    color: 'bg-blue-50 border-blue-200',
    flat: true,
    links: [
      { label: 'Time Off', href: '/settings/timeoff' },
    ],
  },
  {
    id: 'training',
    title: 'Training',
    icon: '🎓',
    description: 'Manage training courses and categories.',
    color: 'bg-blue-50 border-blue-200',
    flat: true,
    links: [
      { label: 'Training', href: '/settings/training' },
    ],
  },
  {
    id: 'users',
    title: 'Users & Roles',
    icon: '👥',
    description: 'Create logins, assign roles and manage access.',
    color: 'bg-indigo-50 border-indigo-200',
    flat: true,
    // Listed only for people who may read users; the API enforces the same rule.
    permission: 'USER:READ',
    links: [
      { label: 'Users & Roles', href: '/settings/users' },
    ],
  },
  {
    id: 'appearance',
    title: 'Appearance',
    icon: '🎨',
    description: 'Customize colors, form fields and action buttons.',
    color: 'bg-purple-50 border-purple-200',
    links: [
      { label: 'Sign-in Page', href: '/settings/appearance/login' },
      { label: 'Button & Header Color', href: '/settings/appearance' },
      { label: 'Form Field Style', href: '/settings/appearance/text-box' },
      { label: 'Font Style', href: '/settings/appearance/font' },
      { label: 'Edit & Delete Buttons', href: '/settings/appearance/actions' },
      { label: 'Toast Messages', href: '/settings/appearance/toast' },
      { label: 'Employee Photo Style', href: '/settings/appearance/photo' },
      { label: 'Icons', href: '/settings/appearance/icons' },
    ],
  },
];

// Only these categories are shown for now. Add an id here to show another category again.
// The order here is the order shown on the page.
const VISIBLE_CATEGORY_IDS = ['org-structure', 'access-level', 'company-directory', 'timeoff', 'holidays', 'training', 'users', 'appearance'];
const SETUP_CATEGORIES = VISIBLE_CATEGORY_IDS.flatMap((id) => ALL_SETUP_CATEGORIES.filter((c) => c.id === id));

export default function SetupConfigurationPage() {
  const menuIcon = useMenuIcons();
  const user = useAuthStore((s) => s.user);
  const categories = SETUP_CATEGORIES.filter((c) => !('permission' in c) || can(user, c.permission as string));
  const [selectedCategory, setSelectedCategory] = useState(SETUP_CATEGORIES[0]);
  const [selectedLink, setSelectedLink] = useState<{ label: string; href: string } | null>(null);
  // Bumped on every menu click, so the frame reopens on the page's home even if it is already showing it.
  const [visit, setVisit] = useState(0);
  // A page in the frame can ask for the whole width.
  const [fullWidth, setFullWidth] = useState(false);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.type === 'setup:full-width') setFullWidth(!!e.data.open);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // The sidebar's Settings link, clicked while this page is already open.
  useEffect(() => {
    const goHome = () => {
      setSelectedCategory(SETUP_CATEGORIES[0]);
      setSelectedLink(null);
      setFullWidth(false);
    };
    window.addEventListener('setup:home', goHome);
    return () => window.removeEventListener('setup:home', goHome);
  }, []);

  return (
    <div className="h-[calc(100vh-72px)] flex flex-col bg-gray-50 overflow-hidden">
      <div className="bg-white border-b border-gray-200 px-6 py-3 shrink-0">
        <h1 className="text-xl font-bold text-gray-900">Setup & Configuration</h1>
        <p className="text-sm text-gray-600">Configure your organization, people and HR processes.</p>
      </div>

      <main className="flex-1 min-h-0">
        <div className="flex gap-0 h-full">
          {/* Left Column - Categories */}
          <div className={`app-side-menu w-64 bg-white border border-gray-200 overflow-hidden flex-col ${fullWidth ? 'hidden' : 'flex'}`}>
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h3 className="font-semibold text-gray-900 text-sm">Configuration</h3>
            </div>
            <nav className="p-2 space-y-1 overflow-y-auto flex-1">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => {
                    setSelectedCategory(category);
                    // Flat categories have no submenu: open their page straight away.
                    setSelectedLink(category.flat ? category.links[0] : null);
                    setVisit((v) => v + 1);
                  }}
                  className={`w-full text-left px-3 py-2 rounded font-medium text-sm transition ${
                    selectedCategory.id === category.id
                      ? 'bg-indigo-100 header-text border-l-4 border-indigo-600'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span className="mr-2 empty:hidden">{menuIcon(category.title)}</span>
                  {category.title}
                </button>
              ))}
            </nav>
          </div>

          {/* Middle Column - Submenu Items (not shown for flat categories) */}
          {!selectedCategory.flat && (
            <div className="app-side-menu w-80 bg-white border-t border-b border-r border-gray-200 overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
                <h3 className="font-semibold text-gray-900 text-sm">{selectedCategory.title}</h3>
              </div>
              <nav className="p-2 space-y-1 overflow-y-auto flex-1">
                {selectedCategory.links.map((link, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedLink(link);
                      setVisit((v) => v + 1);
                    }}
                    className={`w-full text-left block px-3 py-2 rounded font-medium text-sm transition ${
                      selectedLink?.href === link.href
                        ? 'bg-indigo-100 header-text border-l-4 border-indigo-600 pl-2'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <span aria-hidden className="mr-2 empty:hidden">{menuIcon(link.href)}</span>
                    {link.label}
                  </button>
                ))}
              </nav>
            </div>
          )}

          {/* Right Column - Content Area with Iframe */}
          <div className="flex-1 min-w-0 bg-white border-t border-b border-r border-gray-200 p-0 overflow-hidden">
            {selectedLink ? (
              <iframe
                key={`${selectedLink.href}-${visit}`}
                // A reloaded frame has closed whatever asked for the width.
                onLoad={() => setFullWidth(false)}
                src={`${selectedLink.href}?embedded=true`}
                className="w-full h-full border-none"
                title={selectedLink.label}
              />
            ) : (
              <div className="p-8 text-center flex items-center justify-center h-full">
                <div>
                  <div className="text-5xl mb-4 empty:hidden">{menuIcon(selectedCategory.title)}</div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedCategory.title}</h2>
                  <p className="text-gray-600">{selectedCategory.description}</p>
                  <p className="text-gray-500 mt-6">Select an item from the menu to view</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
