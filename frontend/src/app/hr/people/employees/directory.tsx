'use client';

import { useEffect, useState } from 'react';
import type { DirectoryField } from '@/lib/directory';
import DefaultAvatar from '@/components/DefaultAvatar';

export interface DirectoryPerson {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  title: string;
  department: string;
  photo: string | null;
  place: string;
  timeZone: string | null;
  division: string;
  facebook: string;
  email: string;
  workPhone: string;
  extension: string;
  mobile: string;
  linkedin: string;
  twitter: string;
  manager: string;
  directReports: number;
  status: string; // empty for an active employee
}

const ICONS = {
  email: 'M3 6h18v12H3zM3 7l9 7 9-7',
  work: 'M4 21V4h9v17M13 9h7v12M2 21h20M7 8h3M7 12h3M7 16h3M16 13h1M16 17h1',
  mobile: 'M7 3h10v18H7zM11 18h2',
  manager: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 12a3 3 0 100-6 3 3 0 000 6zM6.5 18c1-2.5 3-3.5 5.5-3.5s4.5 1 5.5 3.5',
  reports: 'M9 3h6v5H9zM3 16h4v5H3zM10 16h4v5h-4zM17 16h4v5h-4zM12 8v8M5 16v-4h14v4',
  chart: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const line = 'flex items-center gap-2';

// Square badges; the letters are cut out of the shape.
const SOCIAL = [
  ['linkedin', 'LinkedIn', 'M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zm2 7v8h2.7v-8zm1.35-4a1.55 1.55 0 100 3.1 1.55 1.55 0 000-3.1zM11 10v8h2.7v-4.2c0-1.1.5-1.8 1.4-1.8s1.2.7 1.2 1.8V18H19v-4.8c0-2.3-1.2-3.4-2.9-3.4a2.6 2.6 0 00-2.4 1.3V10z'],
  ['twitter', 'X (Twitter)', 'M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1zm2 3l4.6 6.2L6 18h1.6l3.8-4.6L14.5 18H18l-4.8-6.5L17.5 6h-1.6l-3.5 4.3L9.500 6zm2.3 1.2h1.4l6 9.6h-1.4z'],
  ['facebook', 'Facebook', 'M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1h-5v-6.5h2.300l.4-2.700H15V9.200c0-.8.4-1.400 1.5-1.400h1.300V5.4c-.5-.1-1.200-.2-2-.2-2.100 0-3.500 1.300-3.500 3.600v2H10v2.700h2.300V21H4a1 1 0 01-1-1V4a1 1 0 011-1z'],
] as const;

export default function Directory({
  people,
  onViewInChart,
  actions,
  onOpen,
  fields,
  preview,
}: {
  people: DirectoryPerson[];
  onViewInChart?: (id: string) => void; // left out when the org chart is not available
  actions?: (id: string) => React.ReactNode;
  onOpen?: (id: string) => void;
  fields: Record<DirectoryField, boolean>; // what the directory settings allow
  preview?: boolean;
}) {
  // Local times are refreshed while the page stays open.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const localTime = (timeZone: string) => {
    try {
      return `${now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone })} local time`;
    } catch {
      return '';
    }
  };

  // Grouped by the first letter of the last name.
  const groups = new Map<string, DirectoryPerson[]>();
  [...people]
    .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName))
    .forEach((p) => {
      const letter = (p.lastName || p.firstName).charAt(0).toUpperCase() || '#';
      groups.set(letter, [...(groups.get(letter) || []), p]);
    });

  return (
    <div className={`bg-white rounded-xl border border-gray-200 ${preview ? 'px-5' : 'p-5'}`}>
      {Array.from(groups).map(([letter, list]) => (
        <section key={letter}>
          {!preview && <h2 className="px-5 py-2.5 rounded-lg bg-gray-100 text-lg font-bold text-indigo-800">{letter}</h2>}
          <ul className="divide-y divide-gray-200">
            {list.map((p) => (
              <li
                key={p.id}
                onDoubleClick={(event) => {
                  if (!(event.target as HTMLElement).closest('button, a')) onOpen?.(p.id);
                }}
                className="grid grid-cols-1 md:grid-cols-[auto_1fr] xl:grid-cols-[auto_1.4fr_1fr_1fr] gap-x-6 gap-y-3 py-6 text-sm text-gray-600">
                {p.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img data-photo src={p.photo} alt="" className="w-24 h-24 rounded-2xl object-cover" />
                ) : (
                  <DefaultAvatar className="w-24 h-24 rounded-2xl">
                    <span data-photo className="w-24 h-24 rounded-2xl bg-indigo-100 text-indigo-700 text-2xl font-bold flex items-center justify-center">
                      {`${p.firstName.charAt(0)}${p.lastName.charAt(0)}`.toUpperCase()}
                    </span>
                  </DefaultAvatar>
                )}
                <div className="space-y-1 min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-indigo-800">{p.name}</span>
                    {p.status && <span className="px-2 py-0.5 rounded-full bg-gray-100 text-xs font-semibold text-gray-700">{p.status}</span>}
                  </p>
                  <p>{[p.title, fields.department ? p.department : ''].filter(Boolean).join(' in ')}</p>
                  {fields.location && <p>{[p.place, p.timeZone ? localTime(p.timeZone) : ''].filter(Boolean).join(' | ')}</p>}
                  {fields.division && p.division && <p>{p.division}</p>}
                  {SOCIAL.some(([key]) => fields[key] && p[key]) && (
                    <p className="flex gap-1.5 pt-1">
                      {SOCIAL.filter(([key]) => fields[key] && p[key]).map(([key, label, path]) => (
                        <a key={key} href={p[key]} target="_blank" rel="noopener noreferrer" aria-label={`${p.name} on ${label}`} title={label} className="text-gray-500 hover:text-indigo-700">
                          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                            <path d={path} />
                          </svg>
                        </a>
                      ))}
                    </p>
                  )}
                </div>
                <div className="space-y-2 min-w-0 md:col-start-2 xl:col-start-auto">
                  {fields.email && p.email && (
                    <a href={`mailto:${encodeURIComponent(p.email)}`} className={`${line} hover:text-indigo-700`}>
                      <Icon name="email" />
                      <span className="truncate">{p.email}</span>
                    </a>
                  )}
                  {fields.workPhone && p.workPhone && (
                    <p className={line}>
                      <Icon name="work" />
                      {p.workPhone}
                      {fields.workExt && p.extension && ` Ext. ${p.extension}`}
                    </p>
                  )}
                  {/* The extension stands alone when the work phone is hidden. */}
                  {!(fields.workPhone && p.workPhone) && fields.workExt && p.extension && (
                    <p className={line}>
                      <Icon name="work" />
                      Ext. {p.extension}
                    </p>
                  )}
                  {fields.mobile && p.mobile && (
                    <p className={line}>
                      <Icon name="mobile" />
                      {p.mobile}
                    </p>
                  )}
                </div>
                <div className="space-y-2 md:col-start-2 xl:col-start-auto">
                  {fields.manager && (
                    <p className={line}>
                      <Icon name="manager" />
                      {p.manager ? `Reports to ${p.manager}` : 'No manager assigned'}
                    </p>
                  )}
                  {fields.directReports && (
                    <p className={line}>
                      <Icon name="reports" />
                      {p.directReports} direct {p.directReports === 1 ? 'report' : 'reports'}
                    </p>
                  )}
                  {onViewInChart && (
                    <button type="button" onClick={() => onViewInChart(p.id)} className={`${line} text-indigo-700 hover:underline`}>
                      <Icon name="chart" />
                      View in org chart
                    </button>
                  )}
                  {actions?.(p.id)}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
