'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SubItem {
  label: string;
  href?: string; // no href = not built yet
}

const ITEMS: SubItem[] = [
  { label: 'Devices & connections', href: '/settings/time-attendance/devices' },
  { label: 'Local connectors', href: '/settings/time-attendance/connectors' },
  { label: 'Download connector', href: '/settings/time-attendance/download' },
  { label: 'Policies' },
  { label: 'Employee enrolment' },
];

/** Third-level menu for Settings > Time & Attendance. */
export default function TimeAttendanceSubSidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-56 shrink-0">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sticky top-6">
        <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Time & Attendance</p>
        <nav className="space-y-0.5">
          {ITEMS.map((item) =>
            item.href ? (
              <Link
                key={item.href}
                href={item.href}
                className={`block px-3 py-2 rounded-md text-sm font-medium transition ${
                  pathname === item.href
                    ? 'bg-indigo-50 text-indigo-700 border-l-2 border-indigo-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </Link>
            ) : (
              <div
                key={item.label}
                className="px-3 py-2 rounded-md text-sm text-gray-400 flex justify-between items-center"
                title="Not built yet"
              >
                <span>{item.label}</span>
                <span className="text-[10px] uppercase tracking-wide">soon</span>
              </div>
            )
          )}
        </nav>
      </div>
    </aside>
  );
}
