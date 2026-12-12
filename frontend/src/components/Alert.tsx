import type { ReactNode } from 'react';

const STYLES = {
  error: 'border-rose-400/25 bg-rose-500/10 text-rose-200',
  success: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200',
  info: 'border-white/10 bg-white/5 text-zinc-300',
};

interface AlertProps {
  kind: keyof typeof STYLES;
  children: ReactNode;
  onDismiss?: () => void;
}

/** A soft coloured message box. Errors are announced to screen readers immediately. */
export function Alert({ kind, children, onDismiss }: AlertProps) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`animate-rise flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur ${STYLES[kind]}`}
    >
      <div>{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="font-semibold opacity-60 transition hover:opacity-100"
          aria-label="Dismiss"
        >
          ✕
        </button>
      )}
    </div>
  );
}
