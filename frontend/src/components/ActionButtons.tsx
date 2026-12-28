'use client';

import React from 'react';
import { ActionStyle, useActionStyle } from '@/lib/actionStyle';

type Kind = 'view' | 'edit' | 'delete';

const EYE = 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z';
const LINE = {
  view: EYE,
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  delete: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
};
const SOLID = {
  view: 'M12 5C5.5 5 2 12 2 12s3.5 7 10 7 10-7 10-7-3.5-7-10-7zm0 11a4 4 0 110-8 4 4 0 010 8z',
  edit: 'M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.33-2.34a1 1 0 0 0-1.42 0l-1.83 1.84 3.75 3.75 1.83-1.84z',
  delete: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
};
const BOXED = {
  view: EYE,
  edit: 'M11 5H5v14h14v-6M17.5 3.5l3 3L12 15H9v-3l8.5-8.5z',
  delete: 'M6 6l12 12M18 6L6 18',
};
const EMOJI = { view: '👁️', edit: '✏️', delete: '🗑️' };

/** The picture for View, Edit or Delete in a given style. The text style has none. */
export function ActionIcon({ kind, variant }: { kind: Kind; variant?: ActionStyle }) {
  const chosen = useActionStyle();
  const style = variant ?? chosen;
  if (style === 'text') return null;
  if (style === 'emoji') return <span aria-hidden>{EMOJI[kind]}</span>;
  const solid = style === 'solid';
  const path = solid ? SOLID[kind] : style === 'square' ? BOXED[kind] : LINE[kind];
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill={solid ? 'currentColor' : 'none'}
      stroke={solid ? 'none' : 'currentColor'}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={path} />
    </svg>
  );
}

interface ActionButtonsProps {
  onView?: () => void;
  viewTitle?: string;
  viewLabel?: string;
  onEdit?: () => void;
  onDelete?: () => void;
  showEdit?: boolean;
  showDelete?: boolean;
  /** Hover text. */
  editTitle?: string;
  deleteTitle?: string;
  /** Words shown by the text styles; default to the hover text. */
  editLabel?: string;
  deleteLabel?: string;
  /** Picture for a button that is not really Edit or Delete (View, Download...). */
  editIcon?: string;
  deleteIcon?: string;
  /** Overrides the saved choice, for previews. */
  variant?: ActionStyle;
}

export default function ActionButtons({
  onView,
  viewTitle = 'View',
  viewLabel = viewTitle,
  onEdit,
  onDelete,
  showEdit = true,
  showDelete = true,
  editTitle = 'Edit',
  deleteTitle = 'Delete',
  editLabel = editTitle,
  deleteLabel = deleteTitle,
  editIcon,
  deleteIcon,
  variant,
}: ActionButtonsProps) {
  const chosen = useActionStyle();
  const style = variant ?? chosen;
  const hasText = style === 'text' || style === 'iconText';

  const button = (kind: Kind, onClick: () => void, title: string, label: string, custom?: string) => {
    const colour =
      kind === 'view'
        ? 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
        : kind === 'edit'
        ? 'text-blue-600 hover:text-blue-900 hover:bg-blue-50'
        : 'text-red-600 hover:text-red-900 hover:bg-red-50';
    const tint = kind === 'view' ? 'bg-gray-100 hover:bg-gray-200' : kind === 'edit' ? 'bg-blue-50 hover:bg-blue-100' : 'bg-red-50 hover:bg-red-100';
    const shape =
      style === 'circle'
        ? `h-8 w-8 justify-center rounded-full ${tint}`
        : hasText
          ? 'gap-1 rounded px-2 py-1 text-sm font-semibold'
          : 'rounded p-2';
    return (
      <button type="button" onClick={onClick} className={`inline-flex items-center transition ${colour} ${shape}`} title={title} aria-label={title}>
        {style !== 'text' && (custom ? <span aria-hidden>{custom}</span> : <ActionIcon kind={kind} variant={style} />)}
        {hasText && label}
      </button>
    );
  };

  return (
    <div className="inline-flex items-center gap-2 align-middle">
      {onView && button('view', onView, viewTitle, viewLabel)}
      {showEdit && onEdit && button('edit', onEdit, editTitle, editLabel, editIcon)}
      {showDelete && onDelete && button('delete', onDelete, deleteTitle, deleteLabel, deleteIcon)}
    </div>
  );
}
