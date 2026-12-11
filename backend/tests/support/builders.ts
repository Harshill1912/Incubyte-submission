import { NewEvent } from '../../src/repositories/event-repository';

/** The moment the unit tests pretend it is "now". */
export const NOW = new Date('2026-12-15T10:00:00.000Z');

export function daysFromNow(days: number): Date {
  return new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000);
}

/** A valid event; each test overrides only the fields it cares about. */
export function anEvent(overrides: Partial<NewEvent> = {}): NewEvent {
  return {
    code: 'EVT-001',
    name: 'Indie Music Night',
    venue: 'Town Hall, Ahmedabad',
    category: 'concert',
    startsAt: daysFromNow(7),
    ticketPricePaise: 50_000,
    seatsAvailable: 100,
    ...overrides,
  };
}
