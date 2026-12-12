import type { Booking, EventItem, User } from '../api/types';

/** The moment the component tests pretend it is "now". */
export const NOW = new Date('2026-12-15T10:00:00.000Z');

export function daysFromNow(days: number): string {
  return new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}

export function anEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'event-1',
    code: 'ROCK-26',
    name: 'Rock Fest',
    venue: 'Riverfront Arena',
    category: 'concert',
    startsAt: daysFromNow(7),
    ticketPricePaise: 50_000,
    seatsAvailable: 100,
    ...overrides,
  };
}

export function aBooking(overrides: Partial<Booking> = {}): Booking {
  const event = anEvent();
  return {
    id: 'booking-1',
    userId: 'user-1',
    eventId: event.id,
    tickets: 2,
    totalPricePaise: 100_000,
    bookedAt: daysFromNow(-1),
    status: 'confirmed',
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
    },
    ...overrides,
  };
}

export function aUser(overrides: Partial<User> = {}): User {
  return { id: 'user-1', name: 'Asha', email: 'asha@example.com', role: 'user', ...overrides };
}
