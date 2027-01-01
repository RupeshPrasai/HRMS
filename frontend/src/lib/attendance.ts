'use client';

import { useEffect, useState } from 'react';
import { apiClient, getErrorMessage } from './api';
import { ALL_COMPANIES, ORG_PREFIX, useSelectedCompanyId } from './companyScope';

export interface LocationOption {
  id: string;
  name: string;
  company_id: string;
}

export const DEVICE_STATUS_LABEL: Record<string, string> = {
  NEW: 'Not checked yet',
  OK: 'OK',
  OFFLINE: 'Offline',
  CHECK_COMM_KEY: 'Check comm key',
  SERIAL_MISMATCH: 'Serial mismatch',
};

export const HEALTH: Record<string, [string, string]> = {
  ONLINE: ['Online', 'bg-green-100 text-green-800'],
  STALE: ['Not responding', 'bg-amber-100 text-amber-800'],
  OFFLINE: ['Offline', 'bg-red-100 text-red-800'],
  NEVER: ['Never connected', 'bg-gray-100 text-gray-700'],
  INACTIVE: ['Switched off', 'bg-gray-100 text-gray-500'],
};

/** "45 min slow", from device time minus server time. */
export const clockText = (seconds: number) => {
  const minutes = Math.round(Math.abs(seconds) / 60);
  return minutes < 1 ? 'Correct' : `${minutes} min ${seconds < 0 ? 'slow' : 'fast'}`;
};

export const TIMEZONES = ['Asia/Kathmandu', 'Asia/Kolkata', 'UTC'];

/**
 * The company these pages manage: the company picked in the top bar. Devices and connectors
 * belong to one company, so "All companies" and organisation-wide views need a choice first.
 */
export function useAttendanceScope() {
  const selectedCompanyId = useSelectedCompanyId();
  const companyId =
    selectedCompanyId !== ALL_COMPANIES && !selectedCompanyId.startsWith(ORG_PREFIX) ? selectedCompanyId : null;
  const [orgId, setOrgId] = useState<string | null>(null);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [error, setError] = useState('');
  const [locationsLoaded, setLocationsLoaded] = useState(false);

  useEffect(() => {
    apiClient
      .getOrganizations()
      .then((res) => setOrgId(res.data[0]?.id ?? null))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load the organization')));
  }, []);

  useEffect(() => {
    if (!orgId || !companyId) {
      setLocations([]);
      setLocationsLoaded(false);
      return;
    }
    setLocationsLoaded(false);
    apiClient
      .getLocations(orgId, companyId)
      // The API also returns parent companies' locations (for record visibility). A device or
      // connector belongs to one company, so only that company's branches are offered.
      .then((res) => setLocations((res.data as LocationOption[]).filter((l) => l.company_id === companyId)))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load branches')))
      .finally(() => setLocationsLoaded(true));
  }, [orgId, companyId]);

  return {
    companyId,
    locations,
    error,
    hint: !companyId
      ? 'Choose a company in the top bar to manage its devices and connectors.'
      : locationsLoaded && locations.length === 0
        ? 'This company has no branches yet. Add one under Organization > Locations first.'
        : '',
  };
}

export const formatTime = (value: string | null | undefined) => (value ? new Date(value).toLocaleString() : '—');
