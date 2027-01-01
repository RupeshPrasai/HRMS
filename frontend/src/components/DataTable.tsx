'use client';

import { MouseEvent, ReactNode, useState } from 'react';
import { PageLoader } from '@/components/PageLoader';

export interface Column<T> {
  header: string;
  /** Shown in place of the header text. `header` still names the column. */
  title?: ReactNode;
  cell: (row: T) => ReactNode;
  /** Makes the column sortable: the text it is ordered by. */
  sortValue?: (row: T) => string;
  /** Extra classes for this column's cells. */
  className?: string;
  /** Extra classes for this column's header. */
  headerClassName?: string;
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  /** Shown when there are no rows. */
  empty: ReactNode;
  /** Leaves out the card, for a table that already sits inside one. */
  bare?: boolean;
  /** Adds a checkbox to every row, for bulk actions. */
  selection?: {
    picked: Set<string>;
    onChange: (picked: Set<string>) => void;
    /** Read by screen readers, e.g. "Select Asha Rai". */
    label: (row: T) => string;
  };
  /** Runs on double-click of a row, except on a checkbox, button or link. */
  onRowOpen?: (row: T) => void;
  /** Runs on a single click of a row, e.g. to show its details beside the table. */
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string;
}

const checkbox = 'w-5 h-5 align-middle accent-indigo-600';

/** The list table used on the People page: sortable headers, optional selection, in a white card. */
export default function DataTable<T>({ columns, rows, rowKey, loading, empty, bare, selection, onRowOpen, onRowClick, rowClassName }: Props<T>) {
  const [sort, setSort] = useState<{ header: string; asc: boolean } | null>(null);

  if (loading) return <PageLoader />;
  if (!rows.length) {
    return <p className={`text-center text-gray-500 text-sm py-10 ${bare ? '' : 'bg-white rounded-xl border border-gray-200'}`}>{empty}</p>;
  }

  // Until a header is clicked, rows stay in the order they were given.
  const by = columns.find((c) => c.header === sort?.header)?.sortValue;
  const shown = by ? [...rows].sort((a, b) => by(a).localeCompare(by(b), undefined, { numeric: true }) * (sort!.asc ? 1 : -1)) : rows;

  // Only rows on screen count, so a row hidden by a filter never looks selected.
  const chosen = selection ? rows.filter((r) => selection.picked.has(rowKey(r))).length : 0;
  const allChosen = chosen === rows.length;
  const togglePick = (id: string) => {
    const next = new Set(selection!.picked);
    if (!next.delete(id)) next.add(id);
    selection!.onChange(next);
  };

  const open = (row: T) => (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest('input, button, a')) onRowOpen?.(row);
  };

  return (
    <div className={bare ? 'overflow-x-auto' : 'bg-white rounded-xl border border-gray-200 overflow-x-auto'}>
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-left text-xs text-gray-500 border-b border-gray-200">
          <tr>
            {selection && (
              <th className="w-16 px-5 py-4">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={allChosen}
                  ref={(el) => {
                    if (el) el.indeterminate = chosen > 0 && !allChosen;
                  }}
                  onChange={() => selection.onChange(allChosen ? new Set() : new Set(rows.map(rowKey)))}
                  className={checkbox}
                />
              </th>
            )}
            {columns.map((c) => {
              const active = sort?.header === c.header;
              return (
                <th
                  key={c.header}
                  className={`px-3 py-4 font-semibold first:pl-5 ${c.headerClassName ?? ''}`}
                  aria-sort={c.sortValue ? (active ? (sort.asc ? 'ascending' : 'descending') : 'none') : undefined}
                >
                  {c.sortValue ? (
                    <button type="button" className="font-semibold hover:text-gray-900" onClick={() => setSort({ header: c.header, asc: active ? !sort.asc : true })}>
                      {c.header}
                      {active && (sort.asc ? ' ↑' : ' ↓')}
                    </button>
                  ) : (
                    (c.title ?? c.header)
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => {
            const id = rowKey(row);
            return (
              <tr
                key={id}
                onClick={onRowClick && (() => onRowClick(row))}
                onDoubleClick={open(row)}
                className={`border-b border-gray-100 last:border-0 hover:bg-gray-50 ${onRowClick ? 'cursor-pointer' : ''} ${rowClassName?.(row) ?? ''}`}
              >
                {selection && (
                  <td className="px-5 py-3">
                    <input type="checkbox" aria-label={selection.label(row)} checked={selection.picked.has(id)} onChange={() => togglePick(id)} className={checkbox} />
                  </td>
                )}
                {columns.map((c) => (
                  <td key={c.header} className={`px-3 py-3 first:pl-5 ${c.className ?? ''}`}>{c.cell(row)}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
