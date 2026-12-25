import React from 'react';

interface ActionButtonsProps {
  onEdit?: () => void;
  onDelete?: () => void;
  showEdit?: boolean;
  showDelete?: boolean;
  editTitle?: string;
  deleteTitle?: string;
  editIcon?: string;
  deleteIcon?: string;
}

export default function ActionButtons({
  onEdit,
  onDelete,
  showEdit = true,
  showDelete = true,
  editTitle = 'Edit',
  deleteTitle = 'Delete',
  editIcon = '✏️',
  deleteIcon = '🗑️',
}: ActionButtonsProps) {
  return (
    <div className="space-x-3 flex">
      {showEdit && onEdit && (
        <button
          onClick={onEdit}
          className="text-blue-600 hover:text-blue-900 hover:bg-blue-50 p-2 rounded transition"
          title={editTitle}
        >
          {editIcon}
        </button>
      )}
      {showDelete && onDelete && (
        <button
          onClick={onDelete}
          className="text-red-600 hover:text-red-900 hover:bg-red-50 p-2 rounded transition"
          title={deleteTitle}
        >
          {deleteIcon}
        </button>
      )}
    </div>
  );
}
