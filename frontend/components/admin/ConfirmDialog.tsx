'use client';

import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// A branded stand-in for window.confirm(), used everywhere the admin console
// needs a yes/no before an action (deleting a product, etc).
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={busy ? undefined : onCancel} />
      <div
        role="alertdialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-sm overflow-hidden rounded-[24px] bg-white shadow-[0_28px_70px_-24px_rgba(23,24,39,0.35)]"
      >
        <div className="p-6">
          <div
            className={`mb-4 flex h-11 w-11 items-center justify-center rounded-full ${
              danger
                ? 'bg-[var(--g1-danger-bg)] text-[var(--g1-danger)]'
                : 'bg-[var(--g1-primary-container)] text-[var(--g1-primary)]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2 className="font-display text-lg text-[var(--g1-ink)]">{title}</h2>
          <p className="mt-1.5 text-sm text-[var(--g1-ink-muted)]">{message}</p>
        </div>
        <div className="flex gap-3 border-t border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex-1 rounded-full border border-[var(--g1-border-soft)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--g1-ink)] transition hover:border-[var(--g1-primary)] hover:text-[var(--g1-primary)] disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60 ${
              danger
                ? 'bg-[var(--g1-danger)] hover:bg-[var(--g1-danger-ink)]'
                : 'bg-[var(--g1-primary)] hover:bg-[var(--g1-primary-deep)]'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
