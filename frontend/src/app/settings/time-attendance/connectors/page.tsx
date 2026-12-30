'use client';

import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { formatTime, useAttendanceScope } from '@/lib/attendance';
import { ConfirmDialog, useConfirmDialog } from '@/components/ConfirmDialog';

interface Connector {
  id: string;
  name: string;
  location: { id: string; name: string } | null;
  machine_name: string | null;
  version: string | null;
  status: string;
  online: boolean;
  last_heartbeat_at: string | null;
  last_ip: string | null;
  registered_at: string;
}

interface IssuedToken {
  token: string;
  expires_at: string;
  location: string;
}

const input = 'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

function connectorState(c: Connector) {
  if (c.status === 'REVOKED') return { label: 'Revoked', className: 'bg-gray-100 text-gray-600' };
  if (c.online) return { label: 'Online', className: 'bg-green-100 text-green-800' };
  return { label: 'Offline', className: 'bg-amber-100 text-amber-800' };
}

export default function ConnectorsPage() {
  const scope = useAttendanceScope();
  const { isOpen, options, confirm, handleConfirm, handleCancel } = useConfirmDialog();
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tokenFormOpen, setTokenFormOpen] = useState(false);
  const [branchId, setBranchId] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [issued, setIssued] = useState<IssuedToken | null>(null);
  const [copied, setCopied] = useState(false);

  const load = () => {
    if (!scope.companyId) {
      setConnectors([]);
      return;
    }
    setLoading(true);
    apiClient
      .getConnectors(scope.companyId)
      .then((res) => setConnectors(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load connectors')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.companyId]);

  const createToken = async () => {
    if (!scope.companyId) return;
    if (!branchId) return setFormError('Choose the branch this connector will serve.');
    setCreating(true);
    setFormError('');
    try {
      const res = await apiClient.createConnectorToken({ company_id: scope.companyId, location_id: branchId });
      const branch = scope.locations.find((l) => l.id === branchId)?.name ?? '';
      setIssued({ token: res.data.token, expires_at: res.data.expires_at, location: branch });
      setCopied(false);
      setTokenFormOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not create the token'));
    } finally {
      setCreating(false);
    }
  };

  const copyToken = async () => {
    if (!issued) return;
    await navigator.clipboard.writeText(issued.token);
    setCopied(true);
  };

  const revoke = (c: Connector) =>
    confirm(
      {
        title: `Revoke ${c.name}?`,
        message: 'The connector stops sending data and cannot reconnect. Registering it again needs a new token.',
        confirmText: 'Revoke connector',
        isDangerous: true,
      },
      async () => {
        await apiClient.revokeConnector(c.id);
        load();
      }
    );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Local connectors</h2>
          <p className="text-gray-600 mt-1">The Windows connector at each branch. It registers with a one-time token and reports its heartbeat here.</p>
        </div>
        <button
          onClick={() => {
            setTokenFormOpen(true);
            setFormError('');
            setBranchId(scope.locations[0]?.id ?? '');
          }}
          disabled={!scope.companyId}
          className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50"
        >
          + New registration token
        </button>
      </div>

      {(scope.hint || scope.error || error) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
          {scope.error || error || scope.hint}
        </div>
      )}

      {tokenFormOpen && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-4">
          <h3 className="text-lg font-bold text-gray-900">New registration token</h3>
          <div className="max-w-md">
            <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
            <select className={input} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Choose a branch</option>
              {scope.locations.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>
          <p className="text-sm text-gray-600">The token works once and expires after 30 minutes.</p>
          {formError && <p className="text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-3">
            <button onClick={() => setTokenFormOpen(false)} className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={createToken} disabled={creating} className="px-4 py-2 rounded-md bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {creating ? 'Creating…' : 'Create token'}
            </button>
          </div>
        </div>
      )}

      {issued && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-6 space-y-3">
          <h3 className="text-lg font-bold text-indigo-900">Copy this token now</h3>
          <p className="text-sm text-indigo-900">
            For {issued.location || 'the branch'}. It is shown once and expires at {formatTime(issued.expires_at)}. Enter it in the connector's first-run screen.
          </p>
          <div className="flex items-center gap-3">
            <code className="flex-1 break-all bg-white border border-indigo-200 rounded-md px-3 py-2 text-sm font-mono">{issued.token}</code>
            <button onClick={copyToken} className="px-4 py-2 rounded-md bg-white border border-indigo-300 text-indigo-700 font-medium hover:bg-indigo-100">
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <button onClick={() => setIssued(null)} className="text-sm text-indigo-700 hover:underline">Done</button>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading connectors…</p>
        ) : connectors.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">{scope.companyId ? 'No connectors registered yet.' : 'Choose a company to see its connectors.'}</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Connector</th>
                <th className="px-4 py-3 font-semibold">Branch</th>
                <th className="px-4 py-3 font-semibold">Machine</th>
                <th className="px-4 py-3 font-semibold">Version</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Last heartbeat</th>
                <th className="px-4 py-3 font-semibold">IP</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {connectors.map((c) => {
                const state = connectorState(c);
                return (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium text-gray-900">{c.name}</td>
                    <td className="px-4 py-3 text-gray-700">{c.location?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{c.machine_name || '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{c.version || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${state.className}`}>{state.label}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{formatTime(c.last_heartbeat_at)}</td>
                    <td className="px-4 py-3 text-gray-700">{c.last_ip || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      {c.status !== 'REVOKED' && (
                        <button onClick={() => revoke(c)} className="text-red-600 hover:text-red-800 font-medium">Revoke</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog isOpen={isOpen} options={options} onConfirm={handleConfirm} onCancel={handleCancel} />
    </div>
  );
}
