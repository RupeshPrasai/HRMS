'use client';

import { useState } from 'react';
import { apiClient, getErrorMessage } from '@/lib/api';
import { CsvRow, parseHolidayCsv } from '@/lib/holidayCsv';
import { ErrorText, Modal, People, primary, secondary } from './shared';

const MAX_ROWS = 200;

interface Props {
  companyId: string;
  options: People;
  onClose: () => void;
  onSaved: (message: string, date: string) => void;
}

export default function ImportDialog({ companyId, options, onClose, onSaved }: Props) {
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const good = rows.filter((r) => !r.error);

  const choose = async (file?: File) => {
    if (!file) return;
    setError('');
    const parsed = parseHolidayCsv(await file.text(), options.locations);
    setRows(parsed.length > MAX_ROWS ? [] : parsed);
    if (!parsed.length) setError('The file has no holidays.');
    if (parsed.length > MAX_ROWS) setError(`A file can hold at most ${MAX_ROWS} holidays.`);
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const { data } = await apiClient.addHolidays(
        companyId,
        good.map((r) => ({
          name: r.name,
          start_date: r.date,
          end_date: r.date,
          source: 'import' as const,
          targets: r.locationId ? [{ type: 'location' as const, target_id: r.locationId }] : [],
        })),
      );
      onSaved(`${data.added} imported${data.skipped ? `, ${data.skipped} already there` : ''}`, good[0].date);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not import the file'));
      setSaving(false);
    }
  };

  return (
    <Modal
      wide
      title="Import holiday list"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondary}>Cancel</button>
          <button type="button" disabled={saving || !good.length} onClick={save} className={primary}>
            {saving ? 'Importing…' : `Import ${good.length} holiday${good.length === 1 ? '' : 's'}`}
          </button>
        </>
      }
    >
      <p className="text-sm text-gray-600">
        A CSV file with the columns <b>date</b> (YYYY-MM-DD), <b>name</b> and <b>location</b> (a location&apos;s name, or <b>all</b>).
      </p>
      <input type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={(e) => choose(e.target.files?.[0])} className="text-sm" />
      {rows.length > 0 && (
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-600">
            <tr>
              {['Line', 'Date', 'Holiday', 'Location', ''].map((h) => (
                <th key={h} className="px-2 py-1 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r) => (
              <tr key={r.line} className={r.error ? 'bg-red-50' : ''}>
                <td className="px-2 py-1 text-gray-500">{r.line}</td>
                <td className="px-2 py-1">{r.date}</td>
                <td className="px-2 py-1">{r.name}</td>
                <td className="px-2 py-1">{r.location}</td>
                <td className="px-2 py-1 text-red-700">{r.error}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length > good.length && <p className="text-sm text-amber-800">{rows.length - good.length} row(s) with errors will be left out.</p>}
      <ErrorText>{error}</ErrorText>
    </Modal>
  );
}
