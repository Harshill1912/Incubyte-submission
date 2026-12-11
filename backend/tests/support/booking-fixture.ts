import { Event } from '../../src/domain/event';
import { NewEvent } from '../../src/repositories/event-repository';
import { BookingService } from '../../src/services/booking-service';
import { FixedClock } from '../fakes/fixed-clock';
import { InMemoryBookingRepository } from '../fakes/in-memory-booking-repository';
import { InMemoryEventRepository } from '../fakes/in-memory-event-repository';
import { InMemoryTransactionRunner } from '../fakes/in-memory-transaction-runner';
import { anEvent, NOW } from './builders';

/** Everything a booking unit test needs, wired together with in-memory fakes. */
export function createBookingFixture() {
  const clock = new FixedClock(NOW);
  const events = new InMemoryEventRepository();
  const bookings = new InMemoryBookingRepository(events);
  const service = new BookingService(new InMemoryTransactionRunner(events, bookings), bookings, clock);

  return {
    clock,
    events,
    bookings,
    service,
    addEvent: (overrides: Partial<NewEvent> = {}): Promise<Event> => events.create(anEvent(overrides)),
    seatsOf: async (eventId: string): Promise<number | undefined> => (await events.findById(eventId))?.seatsAvailable,
  };
}
