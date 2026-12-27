'use client';

import { useState } from 'react';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDangerous?: boolean;
  confirmDisabled?: boolean;
  itemsLabel?: string;
  items?: string[];
}

interface ConfirmDialogProps {
  isOpen: boolean;
  options: ConfirmDialogOptions;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ isOpen, options, onConfirm, onCancel }: ConfirmDialogProps) {
  if (!isOpen) return null;

  const {
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    isDangerous = false,
    confirmDisabled = false,
    itemsLabel,
    items,
  } = options;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className={`px-6 py-4 ${isDangerous ? 'bg-red-50 border-b border-red-200' : 'bg-yellow-50 border-b border-yellow-200'}`}>
          <h2 className={`text-lg font-semibold ${isDangerous ? 'text-red-900' : 'text-yellow-900'}`}>
            {isDangerous ? '⚠️' : '⚡'} {title}
          </h2>
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          <p className={`text-sm ${isDangerous ? 'text-red-800' : 'text-gray-700'}`}>
            {message}
          </p>
          {items && items.length > 0 && (
            <div className="mt-4">
              {itemsLabel && (
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">{itemsLabel}</p>
              )}
              <ul className="space-y-2 max-h-48 overflow-auto">
                {items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-800"
                  >
                    <span className="text-indigo-500">↳</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-300 text-gray-800 font-semibold rounded-lg hover:bg-gray-400 transition"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={confirmDisabled}
            className={`px-4 py-2 font-semibold rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed ${
              isDangerous
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-yellow-600 text-white hover:bg-yellow-700'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useConfirmDialog() {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmDialogOptions>({
    title: 'Confirm',
    message: 'Are you sure?',
  });
  const [onConfirmCallback, setOnConfirmCallback] = useState<(() => void | Promise<void>) | null>(null);

  const confirm = (opts: ConfirmDialogOptions, callback: () => void | Promise<void>) => {
    setOptions(opts);
    setOnConfirmCallback(() => callback);
    setIsOpen(true);
  };

  const handleConfirm = () => {
    if (onConfirmCallback) {
      const result = onConfirmCallback();
      // Handle both sync and async callbacks
      if (result instanceof Promise) {
        result
          .then(() => {
            setIsOpen(false);
            setOnConfirmCallback(null);
          })
          .catch((error) => {
            console.error('Confirmation callback error:', error);
            setIsOpen(false);
            setOnConfirmCallback(null);
          });
      } else {
        setIsOpen(false);
        setOnConfirmCallback(null);
      }
    } else {
      setIsOpen(false);
      setOnConfirmCallback(null);
    }
  };

  const handleCancel = () => {
    setIsOpen(false);
    setOnConfirmCallback(null);
  };

  return {
    isOpen,
    options,
    confirm,
    handleConfirm,
    handleCancel,
  };
}
