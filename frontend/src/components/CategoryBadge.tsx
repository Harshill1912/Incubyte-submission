import type { EventCategory } from '../api/types';

/** The look of each category: badge colours, the poster gradient and an icon. */
export const CATEGORY_STYLES: Record<EventCategory, { badge: string; poster: string; icon: string }> = {
  concert: {
    badge: 'border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-200',
    poster: 'from-fuchsia-500/40 via-violet-600/30 to-indigo-900/20',
    icon: '🎸',
  },
  conference: {
    badge: 'border-sky-400/30 bg-sky-500/15 text-sky-200',
    poster: 'from-sky-500/40 via-indigo-600/30 to-slate-900/20',
    icon: '🎤',
  },
  sports: {
    badge: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200',
    poster: 'from-emerald-500/40 via-teal-600/30 to-slate-900/20',
    icon: '🏟️',
  },
  theatre: {
    badge: 'border-amber-400/30 bg-amber-500/15 text-amber-200',
    poster: 'from-amber-500/40 via-orange-600/30 to-rose-900/20',
    icon: '🎭',
  },
};

export function CategoryBadge({ category }: { category: EventCategory }) {
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize backdrop-blur ${CATEGORY_STYLES[category].badge}`}
    >
      {category}
    </span>
  );
}
