import type { ReactNode } from 'react';

const STYLES = {
  error: 'border-rose-200 bg-rose-50 text-rose-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-slate-200 bg-white text-slate-600',
};

interface AlertProps {
  kind: keyof typeof STYLES;
  children: ReactNode;
  onDismiss?: () => void;
}

/** A coloured message box. Errors are announced to screen readers immediately. */
export function Alert({ kind, children, onDismiss }: AlertProps) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${STYLES[kind]}`}
    >
      <div>{children}</div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="font-semibold opacity-60 hover:opacity-100" aria-label="Dismiss">
          ✕
        </button>
      )}
    </div>
  );
}
