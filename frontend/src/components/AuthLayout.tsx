import type { ReactNode } from 'react';

/** The centred glass card used by the login and register screens. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="animate-rise mb-8 text-center">
          <p className="text-3xl font-semibold tracking-tight text-white">
            <span aria-hidden="true">🎟️ </span>
            Ticket<span className="text-gradient">Nest</span>
          </p>
          <p className="mt-2 text-sm text-zinc-400">Concerts, conferences, sports and theatre. One tap away.</p>
        </div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
          <p className="mt-1 mb-6 text-sm text-zinc-400">{subtitle}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
