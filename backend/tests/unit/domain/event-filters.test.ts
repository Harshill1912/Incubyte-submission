import { Event } from '../../../src/domain/event';
import {
  buildEventFilters,
  CategoryFilter,
  DateRangeFilter,
  NameFilter,
  PriceRangeFilter,
  VenueFilter,
} from '../../../src/domain/event-filters';
import { anEvent } from '../../support/builders';

function event(overrides: Partial<Event> = {}): Event {
  return { id: 'event-1', ...anEvent(), ...overrides };
}

describe('event filters', () => {
  describe('NameFilter', () => {
    it('matches when the name contains the text, ignoring case', () => {
      const filter = new NameFilter('MUSIC');

      expect(filter.matches(event({ name: 'Indie Music Night' }))).toBe(true);
      expect(filter.matches(event({ name: 'Tech Summit' }))).toBe(false);
    });
  });

  describe('VenueFilter', () => {
    it('matches when the venue contains the text, ignoring case', () => {
      const filter = new VenueFilter('town hall');

      expect(filter.matches(event({ venue: 'Town Hall, Ahmedabad' }))).toBe(true);
      expect(filter.matches(event({ venue: 'City Stadium' }))).toBe(false);
    });
  });

  describe('CategoryFilter', () => {
    it('matches only events of that category', () => {
      const filter = new CategoryFilter('sports');

      expect(filter.matches(event({ category: 'sports' }))).toBe(true);
      expect(filter.matches(event({ category: 'concert' }))).toBe(false);
    });
  });

  describe('DateRangeFilter', () => {
    const from = new Date('2027-01-10T00:00:00Z');
    const to = new Date('2027-01-20T00:00:00Z');

    it('matches events that start inside the range, including both ends', () => {
      const filter = new DateRangeFilter(from, to);

      expect(filter.matches(event({ startsAt: from }))).toBe(true);
      expect(filter.matches(event({ startsAt: new Date('2027-01-15T18:00:00Z') }))).toBe(true);
      expect(filter.matches(event({ startsAt: to }))).toBe(true);
      expect(filter.matches(event({ startsAt: new Date('2027-01-09T23:59:59Z') }))).toBe(false);
      expect(filter.matches(event({ startsAt: new Date('2027-01-20T00:00:01Z') }))).toBe(false);
    });

    it('can be open on either side', () => {
      expect(new DateRangeFilter(from, undefined).matches(event({ startsAt: new Date('2030-01-01T00:00:00Z') }))).toBe(true);
      expect(new DateRangeFilter(undefined, to).matches(event({ startsAt: new Date('2020-01-01T00:00:00Z') }))).toBe(true);
    });
  });

  describe('PriceRangeFilter', () => {
    it('matches ticket prices inside the range, including both ends', () => {
      const filter = new PriceRangeFilter(10_000, 50_000);

      expect(filter.matches(event({ ticketPricePaise: 10_000 }))).toBe(true);
      expect(filter.matches(event({ ticketPricePaise: 50_000 }))).toBe(true);
      expect(filter.matches(event({ ticketPricePaise: 9_999 }))).toBe(false);
      expect(filter.matches(event({ ticketPricePaise: 50_001 }))).toBe(false);
    });

    it('can be open on either side', () => {
      expect(new PriceRangeFilter(10_000, undefined).matches(event({ ticketPricePaise: 9_000_000 }))).toBe(true);
      expect(new PriceRangeFilter(undefined, 50_000).matches(event({ ticketPricePaise: 0 }))).toBe(true);
    });
  });

  describe('buildEventFilters', () => {
    it('creates no filters for empty criteria', () => {
      expect(buildEventFilters({})).toEqual([]);
    });

    it('ignores blank text', () => {
      expect(buildEventFilters({ name: '   ', venue: '' })).toEqual([]);
    });

    it('creates one filter per criterion that was given', () => {
      const filters = buildEventFilters({
        name: 'music',
        venue: 'hall',
        category: 'concert',
        dateFrom: new Date('2027-01-01T00:00:00Z'),
        maxPricePaise: 80_000,
      });

      expect(filters.map((filter) => filter.constructor.name)).toEqual([
        'NameFilter',
        'VenueFilter',
        'CategoryFilter',
        'DateRangeFilter',
        'PriceRangeFilter',
      ]);
    });
  });
});
