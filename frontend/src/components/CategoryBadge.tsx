import type { EventCategory } from '../api/types';

const STYLES: Record<EventCategory, string> = {
  concert: 'bg-fuchsia-100 text-fuchsia-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-amber-100 text-amber-800',
};

export function CategoryBadge({ category }: { category: EventCategory }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STYLES[category]}`}>
      {category}
    </span>
  );
}
