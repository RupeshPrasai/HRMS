'use client';

import { useCallback, useEffect, useState } from 'react';
import { ToastKind, ToastSettings, useToastSettings } from '@/lib/toastStyle';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastKind;
  duration?: number;
}

const EVENT = 'hrms-toast';
const ICONS: Record<ToastKind, string> = { success: '✓', delete: '🗑', error: '✕', warning: '⚠', info: 'ℹ' };

let hostReady = false;
// Messages raised while a page is still loading, before the host is listening.
let pending: ToastMessage[] = [];
let count = 0;

/**
 * Shows a message in the app's one toast area. A page inside a frame (Setup & Configuration)
 * hands it to the surrounding window, so messages appear in the same place everywhere.
 */
export function showToast(message: string, type: ToastKind = 'info', duration = 4000) {
  // "... deleted" and "... removed" take the delete colour, whatever the caller labelled them.
  const kind: ToastKind = type === 'success' && /\b(deleted|removed)\b/i.test(message) ? 'delete' : type;
  const toast: ToastMessage = { id: `${Date.now()}-${++count}`, message, type: kind, duration };
  const framed = window.parent !== window;
  if (!framed && !hostReady) {
    pending.push(toast);
    return;
  }
  (framed ? window.parent : window).dispatchEvent(new CustomEvent(EVENT, { detail: toast }));
}

/** One message, drawn in the chosen style. */
export function ToastCard({ toast, settings, onClose }: { toast: ToastMessage; settings: ToastSettings; onClose?: () => void }) {
  const color = settings.colors[toast.type];
  const look: React.CSSProperties = {
    soft: {
      background: `color-mix(in srgb, ${color} 10%, white)`,
      border: `1px solid color-mix(in srgb, ${color} 35%, white)`,
      color: `color-mix(in srgb, ${color} 70%, black)`,
    },
    solid: { background: color, border: `1px solid ${color}`, color: '#fff' },
    bar: { background: '#fff', border: '1px solid #e5e7eb', borderLeft: `5px solid ${color}`, color: '#111827' },
    dark: { background: '#111827', border: '1px solid #111827', color: '#fff' },
  }[settings.look];
  const iconColor = settings.look === 'bar' || settings.look === 'dark' ? color : undefined;

  return (
    <div className="px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 text-sm animate-slideIn min-w-[16rem]" style={look} role="alert">
      <span className="text-lg font-bold" style={{ color: iconColor }} aria-hidden>
        {ICONS[toast.type]}
      </span>
      <span className="flex-1">{toast.message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="text-lg font-bold opacity-60 hover:opacity-100">
        ×
      </button>
    </div>
  );
}

function ToastItem({ toast, settings, remove }: { toast: ToastMessage; settings: ToastSettings; remove: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => remove(toast.id), toast.duration || 4000);
    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, remove]);

  return <ToastCard toast={toast} settings={settings} onClose={() => remove(toast.id)} />;
}

/** Mounted once for the whole app (see providers.tsx). */
export function ToastHost() {
  const settings = useToastSettings();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const remove = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  useEffect(() => {
    const onToast = (e: Event) => {
      const toast = (e as CustomEvent<ToastMessage>).detail;
      setToasts((prev) => [...prev, toast]);
    };
    window.addEventListener(EVENT, onToast);
    hostReady = true;
    setToasts((prev) => [...prev, ...pending]);
    pending = [];
    return () => {
      window.removeEventListener(EVENT, onToast);
      hostReady = false;
    };
  }, []);

  const [vertical, horizontal] = settings.position.split('-');
  return (
    <div
      className="fixed z-[100] flex flex-col gap-3 max-w-md"
      style={{
        // Below the top bar, so the message does not cover its buttons.
        ...(vertical === 'top' ? { top: 84 } : { bottom: 16 }),
        ...(horizontal === 'right' ? { right: 16 } : { left: '50%', transform: 'translateX(-50%)' }),
      }}
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} settings={settings} remove={remove} />
      ))}
    </div>
  );
}

/** Pages still render this; the messages themselves are drawn by ToastHost. */
export function ToastContainer(_props: { toasts: ToastMessage[]; onClose: (id: string) => void }) {
  return null;
}

const NONE: ToastMessage[] = [];
const noop = (_id: string) => {};

export function useToast() {
  return { toasts: NONE, addToast: showToast, removeToast: noop };
}

const FLASH_KEY = 'flash-toast';

/** Keeps a message for the next page, for when the save redirects away from the form. */
export function setFlashToast(message: string) {
  sessionStorage.setItem(FLASH_KEY, message);
}

/** Returns and clears the message kept by setFlashToast, if any. */
export function takeFlashToast(): string | null {
  const message = sessionStorage.getItem(FLASH_KEY);
  sessionStorage.removeItem(FLASH_KEY);
  return message;
}
