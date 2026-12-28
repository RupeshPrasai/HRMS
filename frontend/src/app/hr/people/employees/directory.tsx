'use client';

import { useEffect, useState } from 'react';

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
  region: string;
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

export default function Directory({
  people,
  onViewInChart,
  actions,
  onOpen,
}: {
  people: DirectoryPerson[];
  onViewInChart: (id: string) => void;
  actions?: (id: string) => React.ReactNode;
  onOpen: (id: string) => void;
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
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      {Array.from(groups).map(([letter, list]) => (
        <section key={letter}>
          <h2 className="px-5 py-2.5 rounded-lg bg-gray-100 text-lg font-bold text-indigo-800">{letter}</h2>
          <ul className="divide-y divide-gray-200">
            {list.map((p) => (
              <li
                key={p.id}
                onDoubleClick={(event) => {
                  if (!(event.target as HTMLElement).closest('button, a')) onOpen(p.id);
                }}
                className="grid grid-cols-1 md:grid-cols-[auto_1fr] xl:grid-cols-[auto_1.4fr_1fr_1fr] gap-x-6 gap-y-3 py-6 text-sm text-gray-600">
                {p.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img data-photo src={p.photo} alt="" className="w-24 h-24 rounded-2xl object-cover" />
                ) : (
                  <svg data-photo viewBox="0 0 96 96" className="w-24 h-24 rounded-2xl bg-gray-500" fill="white" aria-hidden="true">
                    <circle cx="48" cy="33" r="18" />
                    <path d="M16 86c0-20 10-29 24-29h16c14 0 24 9 24 29z" />
                  </svg>
                )}
                <div className="space-y-1 min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-indigo-800">{p.name}</span>
                    {p.status && <span className="px-2 py-0.5 rounded-full bg-gray-100 text-xs font-semibold text-gray-700">{p.status}</span>}
                  </p>
                  <p>{[p.title, p.department].filter(Boolean).join(' in ')}</p>
                  <p>{[p.place, p.timeZone ? localTime(p.timeZone) : ''].filter(Boolean).join(' | ')}</p>
                  {p.region && <p>{p.region}</p>}
                  {(p.linkedin || p.twitter) && (
                    <p className="flex gap-3 text-xs font-semibold text-indigo-700">
                      {p.linkedin && <a href={p.linkedin} target="_blank" rel="noopener noreferrer" className="hover:underline">LinkedIn</a>}
                      {p.twitter && <a href={p.twitter} target="_blank" rel="noopener noreferrer" className="hover:underline">Twitter</a>}
                    </p>
                  )}
                </div>
                <div className="space-y-2 min-w-0 md:col-start-2 xl:col-start-auto">
                  <a href={`mailto:${encodeURIComponent(p.email)}`} className={`${line} hover:text-indigo-700`}>
                    <Icon name="email" />
                    <span className="truncate">{p.email}</span>
                  </a>
                  {p.workPhone && (
                    <p className={line}>
                      <Icon name="work" />
                      {p.workPhone}
                      {p.extension && ` Ext. ${p.extension}`}
                    </p>
                  )}
                  {p.mobile && (
                    <p className={line}>
                      <Icon name="mobile" />
                      {p.mobile}
                    </p>
                  )}
                </div>
                <div className="space-y-2 md:col-start-2 xl:col-start-auto">
                  <p className={line}>
                    <Icon name="manager" />
                    {p.manager ? `Reports to ${p.manager}` : 'No manager assigned'}
                  </p>
                  <p className={line}>
                    <Icon name="reports" />
                    {p.directReports} direct {p.directReports === 1 ? 'report' : 'reports'}
                  </p>
                  <button type="button" onClick={() => onViewInChart(p.id)} className={`${line} text-indigo-700 hover:underline`}>
                    <Icon name="chart" />
                    View in org chart
                  </button>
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
