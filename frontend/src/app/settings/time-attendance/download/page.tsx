'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';

interface Release {
  version: string;
  released_at: string;
  file: string;
  size: number;
  sha256: string;
  notes: string;
}

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default function DownloadConnectorPage() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .getConnectorReleases()
      .then((res) => setReleases(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load releases')))
      .finally(() => setLoading(false));
  }, []);

  // The download needs the signed-in user, so the file is fetched here and then saved.
  const download = async (release: Release) => {
    setDownloading(release.version);
    setError('');
    try {
      const res = await apiClient.downloadConnector(release.version);
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = release.file;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(getErrorMessage(err, 'Download failed'));
    } finally {
      setDownloading('');
    }
  };

  const latest = releases[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-gray-900 tracking-tight">Download PeopleOS Connector</h2>
        <p className="text-gray-600 mt-1">The Windows program that runs at a branch and connects its attendance devices to HRMS.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-md px-4 py-3 text-sm">{error}</div>}

      <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-4 py-3 text-sm">
        <strong>Test version.</strong> It registers with HRMS and shows the records on a device. It does not send punches to HRMS yet.
      </div>

      {latest && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-gray-900">Version {latest.version}</h3>
            <p className="text-sm text-gray-600">Windows 64-bit installer, {megabytes(latest.size)}</p>
          </div>
          <button
            onClick={() => download(latest)}
            disabled={!!downloading}
            className="px-5 py-2.5 bg-indigo-600 text-white rounded-md text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {downloading === latest.version ? 'Downloading…' : 'Download installer'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3">Before you install</h3>
          <ul className="list-disc pl-5 space-y-2 text-sm text-gray-700">
            <li>Windows 10 or 11, 64-bit, at the branch.</li>
            <li>An administrator account on that computer.</li>
            <li>The computer can reach the attendance device on the local network (port 4370 by default).</li>
            <li>The computer can reach HRMS over HTTPS.</li>
          </ul>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-3">Installation steps</h3>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-gray-700">
            <li>Run the downloaded file and approve the administrator prompt. Windows may warn that the publisher is unknown, because the installer is not signed yet: choose More info, then Run anyway.</li>
            <li>Open PeopleOS Connector from the desktop or Start menu, choose Register, and enter the HRMS address, a registration token and a name.</li>
            <li>
              Create the token in{' '}
              <Link href="/settings/time-attendance/connectors" className="text-indigo-600 hover:underline">Local connectors</Link>. It works once and expires after 30 minutes.
            </li>
            <li>Check that the connector shows Online in Local connectors.</li>
          </ol>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 overflow-x-auto">
        <h3 className="font-bold text-gray-900 mb-3">Versions</h3>
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              <th className="px-4 py-2 font-semibold">Version</th>
              <th className="px-4 py-2 font-semibold">Released</th>
              <th className="px-4 py-2 font-semibold">SHA-256</th>
              <th className="px-4 py-2 font-semibold">Notes</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {releases.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">{loading ? 'Loading…' : 'No releases yet.'}</td>
              </tr>
            )}
            {releases.map((r) => (
              <tr key={r.version}>
                <td className="px-4 py-2 font-semibold text-gray-900">{r.version}</td>
                <td className="px-4 py-2 whitespace-nowrap">{new Date(r.released_at).toLocaleDateString()}</td>
                <td className="px-4 py-2 font-mono text-xs break-all">{r.sha256}</td>
                <td className="px-4 py-2 text-gray-600">{r.notes}</td>
                <td className="px-4 py-2 text-right">
                  <button onClick={() => download(r)} disabled={!!downloading} className="text-indigo-600 font-semibold hover:underline disabled:opacity-50">
                    Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
