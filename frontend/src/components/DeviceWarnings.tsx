'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { clockText, formatTime } from '@/lib/attendance';

interface Device {
  id: string;
  name: string;
  health: string;
  clock_wrong: boolean;
  clock_offset_seconds: number | null;
  last_connected_at: string | null;
}

/** Says when attendance may be incomplete or wrongly timed because of a device. */
export default function DeviceWarnings({ companyId }: { companyId: string | null }) {
  const [devices, setDevices] = useState<Device[]>([]);

  useEffect(() => {
    setDevices([]);
    if (!companyId) return;
    let current = true;
    const load = () =>
      apiClient
        .getAttendanceDevices(companyId)
        .then((res) => current && setDevices(res.data))
        // The page still works without the warning.
        .catch(() => {});
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [companyId]);

  const warnings = devices.flatMap((d) => [
    ...(d.health === 'STALE' || d.health === 'OFFLINE' ? [`${d.name} has sent nothing since ${formatTime(d.last_connected_at)}. Punches made on it since then are not here yet.`] : []),
    ...(d.health !== 'INACTIVE' && d.clock_wrong ? [`The clock on ${d.name} was ${clockText(d.clock_offset_seconds!)} at its last punch. Set the time on the device.`] : []),
  ]);
  if (!warnings.length) return null;

  return (
    <div role="alert" className="bg-red-50 border border-red-200 text-red-800 rounded-md px-4 py-3 text-sm space-y-1">
      {warnings.map((w) => (
        <p key={w}>{w}</p>
      ))}
      <Link href="/settings/time-attendance/devices" className="font-semibold underline">See devices</Link>
    </div>
  );
}
