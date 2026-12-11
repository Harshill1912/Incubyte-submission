import { Event, EventCategory } from './event';

/**
 * One search rule. Each rule is its own small class, so a new kind of search is added by
 * writing a new class and registering it below - existing filters stay untouched (open/closed).
 */
export interface EventFilter {
  matches(event: Event): boolean;
}

export class NameFilter implements EventFilter {
  constructor(private readonly text: string) {}

  matches(event: Event): boolean {
    return containsIgnoringCase(event.name, this.text);
  }
}

export class VenueFilter implements EventFilter {
  constructor(private readonly text: string) {}

  matches(event: Event): boolean {
    return containsIgnoringCase(event.venue, this.text);
  }
}

export class CategoryFilter implements EventFilter {
  constructor(private readonly category: EventCategory) {}

  matches(event: Event): boolean {
    return event.category === this.category;
  }
}

/** Matches events starting between `from` and `to` (both included). Either side may be left open. */
export class DateRangeFilter implements EventFilter {
  constructor(
    private readonly from?: Date,
    private readonly to?: Date,
  ) {}

  matches(event: Event): boolean {
    const startsAt = event.startsAt.getTime();
    if (this.from && startsAt < this.from.getTime()) return false;
    if (this.to && startsAt > this.to.getTime()) return false;
    return true;
  }
}

/** Matches ticket prices between `min` and `max` paise (both included). Either side may be left open. */
export class PriceRangeFilter implements EventFilter {
  constructor(
    private readonly minPaise?: number,
    private readonly maxPaise?: number,
  ) {}

  matches(event: Event): boolean {
    if (this.minPaise !== undefined && event.ticketPricePaise < this.minPaise) return false;
    if (this.maxPaise !== undefined && event.ticketPricePaise > this.maxPaise) return false;
    return true;
  }
}

/** What a caller may search by. Every field is optional. */
export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  minPricePaise?: number;
  maxPricePaise?: number;
}

/** Each entry turns the criteria into a filter, or null when its criterion was not given. */
const FILTER_FACTORIES: Array<(criteria: EventSearchCriteria) => EventFilter | null> = [
  ({ name }) => (isPresent(name) ? new NameFilter(name) : null),
  ({ venue }) => (isPresent(venue) ? new VenueFilter(venue) : null),
  ({ category }) => (category ? new CategoryFilter(category) : null),
  ({ dateFrom, dateTo }) => (dateFrom || dateTo ? new DateRangeFilter(dateFrom, dateTo) : null),
  ({ minPricePaise, maxPricePaise }) =>
    minPricePaise !== undefined || maxPricePaise !== undefined
      ? new PriceRangeFilter(minPricePaise, maxPricePaise)
      : null,
];

export function buildEventFilters(criteria: EventSearchCriteria): EventFilter[] {
  return FILTER_FACTORIES.map((createFilter) => createFilter(criteria)).filter(
    (filter): filter is EventFilter => filter !== null,
  );
}

function isPresent(text: string | undefined): text is string {
  return text !== undefined && text.trim() !== '';
}

function containsIgnoringCase(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.trim().toLowerCase());
}
