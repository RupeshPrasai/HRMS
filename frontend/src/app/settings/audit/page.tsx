'use client';

import { Fragment, useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { DateRangePicker } from '@/components/DatePicker';

interface Entry {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  old_values: string | null;
  new_values: string | null;
  performed_by_name: string;
  ip_address: string | null;
  created_at: string;
}
interface Result {
  total: number;
  pageSize: number;
  entityTypes: string[];
  users: { id: string; username: string }[];
  items: Entry[];
}

const pretty = (json: string | null) => (json ? JSON.stringify(JSON.parse(json), null, 2) : '—');
const control = 'px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white';

export default function AuditPage() {
  const [filters, setFilters] = useState({ entityType: '', action: '', userId: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Result | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    apiClient
      .getAuditLogs({ ...params, page })
      .then((res) => { if (!stale) { setData(res.data); setError(''); } })
      .catch((err) => { if (!stale) setError(getErrorMessage(err, 'Could not load the audit log')); });
    return () => { stale = true; };
  }, [filters, page]);

  const set = (key: keyof typeof filters, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Audit log</h2>
      {error && <p className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</p>}

      <div className="flex flex-wrap gap-2 mb-4">
        <select aria-label="Record type" className={control} value={filters.entityType} onChange={(e) => set('entityType', e.target.value)}>
          <option value="">All records</option>
          {data?.entityTypes.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Action" className={control} value={filters.action} onChange={(e) => set('action', e.target.value)}>
          <option value="">All actions</option>
          <option>CREATE</option><option>UPDATE</option><option>DELETE</option>
        </select>
        <select aria-label="User" className={control} value={filters.userId} onChange={(e) => set('userId', e.target.value)}>
          <option value="">All users</option>
          {data?.users.map((u) => <option key={u.id} value={u.id}>{u.username}</option>)}
        </select>
        <DateRangePicker
          value={{ from: filters.from, to: filters.to }}
          onChange={({ from, to }) => {
            setFilters((f) => ({ ...f, from, to }));
            setPage(1);
          }}
          className={`${control} min-w-[18rem]`}
        />
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500 border-b">
            <th className="py-2">When</th><th>Who</th><th>Action</th><th>Record</th><th />
          </tr>
        </thead>
        <tbody>
          {data?.items.map((row) => (
            <Fragment key={row.id}>
              <tr className="border-b">
                <td className="py-2">{new Date(row.created_at).toLocaleString()}</td>
                <td>{row.performed_by_name}</td>
                <td>{row.action}</td>
                <td>{row.entity_type} <span className="text-gray-400">{row.entity_id}</span></td>
                <td className="text-right">
                  <button onClick={() => setExpanded(expanded === row.id ? null : row.id)} className="text-indigo-600 font-semibold">
                    {expanded === row.id ? 'Hide' : 'Details'}
                  </button>
                </td>
              </tr>
              {expanded === row.id && (
                <tr className="border-b bg-gray-50">
                  <td colSpan={5} className="p-3">
                    <p className="text-xs text-gray-500 mb-2">IP address: {row.ip_address ?? '—'}</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[['Before', row.old_values], ['After / changes', row.new_values]].map(([label, value]) => (
                        <div key={label as string}>
                          <p className="font-semibold mb-1">{label}</p>
                          <pre className="text-xs bg-white border rounded p-2 overflow-auto max-h-64">{pretty(value)}</pre>
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {data && !data.items.length && <p className="py-4 text-sm text-gray-500">No matching entries.</p>}

      <div className="flex items-center justify-between mt-4 text-sm">
        <span className="text-gray-500">{data?.total ?? 0} entries</span>
        <div className="flex items-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="font-semibold disabled:opacity-40">Previous</button>
          <span>Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="font-semibold disabled:opacity-40">Next</button>
        </div>
      </div>
    </section>
  );
}
