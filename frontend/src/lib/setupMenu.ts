import { can, showsMenu, useAuthStore } from '@/stores/authStore';

type AuthUser = NonNullable<ReturnType<typeof useAuthStore.getState>['user']>;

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
    id: 'holidays',
    title: 'Holidays',
    icon: '🎉',
    description: 'Company and location holidays.',
    color: 'bg-orange-50 border-orange-200',
    flat: true,
    links: [
      { label: 'Holidays', href: '/settings/holidays' },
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
    id: 'time-attendance',
    title: 'Time & Attendance',
    icon: '⏱️',
    description: 'Attendance, shift and break policies, device PINs for employees, attendance devices at each branch and the Windows connector.',
    color: 'bg-teal-50 border-teal-200',
    links: [
      { label: 'Policies', href: '/settings/time-attendance/policies' },
      { label: 'Employee enrolment', href: '/settings/time-attendance/employees' },
      { label: 'Devices & connections', href: '/settings/time-attendance/devices' },
      { label: 'Local connectors', href: '/settings/time-attendance/connectors' },
      { label: 'Download connector', href: '/settings/time-attendance/download' },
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

export const AUDIT_LOG = '/settings/audit';

interface SetupLink {
  label: string;
  href: string;
}

export interface SetupCategory {
  id: string;
  title: string;
  icon: string;
  description: string;
  color: string;
  /** No submenu: the category itself opens its only page. */
  flat?: boolean;
  links: SetupLink[];
}

// Only these categories are shown for now. Add an id here to show another category again.
const VISIBLE_CATEGORY_IDS = ['org-structure', 'access-level', 'company-directory', 'timeoff', 'holidays', 'training', 'time-attendance', 'appearance'];

/** Every setup menu entry in use, whoever may see it. */
export const SETUP_MENU: SetupCategory[] = [
  ...ALL_SETUP_CATEGORIES.filter((c) => VISIBLE_CATEGORY_IDS.includes(c.id)),
  {
    id: 'administration',
    title: 'Administration',
    icon: '🛡️',
    description: 'Users, roles and the audit log.',
    color: 'bg-gray-50 border-gray-200',
    links: [
      { label: 'Users & Roles', href: '/settings/users' },
      { label: 'Audit Log', href: AUDIT_LOG },
    ],
  },
];

/** The rule for people whose access level does not control the menus. */
function shownByRole(user: AuthUser | null, category: string, href: string) {
  if (category === 'time-attendance') return can(user, 'ATTENDANCE:READ');
  if (category === 'holidays') return can(user, 'HOLIDAYS:READ');
  return href !== '/settings/users' || can(user, 'USER:READ');
}

// Hiding links is convenience only; the API enforces access.
export function setupCategories(user: AuthUser | null): SetupCategory[] {
  return SETUP_MENU.map((c) => ({
    ...c,
    links: c.links.filter((l) =>
      // The audit log covers every company, so no access level can open it.
      l.href === AUDIT_LOG ? !!user?.roles?.includes('Admin') : showsMenu(user, l.href, shownByRole(user, c.id, l.href)),
    ),
  })).filter((c) => c.links.length > 0);
}

/** The menu link a page belongs to: the longest link that is the page or a parent of it. */
export function activeLink(categories: SetupCategory[], pathname: string): { category: SetupCategory; link: SetupLink } | null {
  // The company detail pages live outside /settings but belong to Company Info.
  const path = pathname.startsWith('/hr/organization/') ? '/settings/organization/company' : pathname;
  let best: { category: SetupCategory; link: SetupLink } | null = null;
  for (const category of categories) {
    for (const link of category.links) {
      if ((path === link.href || path.startsWith(`${link.href}/`)) && link.href.length > (best?.link.href.length ?? 0)) {
        best = { category, link };
      }
    }
  }
  return best;
}
