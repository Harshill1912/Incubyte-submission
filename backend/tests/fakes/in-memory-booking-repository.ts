import { randomUUID } from 'crypto';
import { Booking } from '../../src/domain/booking';
import { BookingReader, BookingWithEvent, BookingWriter, NewBooking } from '../../src/repositories/booking-repository';
import { InMemoryEventRepository } from './in-memory-event-repository';

/** Test double: keeps bookings in an array instead of a database. */
export class InMemoryBookingRepository implements BookingReader, BookingWriter {
  bookings: Booking[] = [];

  constructor(private readonly events: InMemoryEventRepository) {}

  async findById(id: string): Promise<Booking | null> {
    const booking = this.bookings.find((candidate) => candidate.id === id);
    return booking ? { ...booking } : null;
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const own = this.bookings
      .filter((booking) => booking.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());

    return Promise.all(
      own.map(async (booking) => {
        const event = await this.events.findById(booking.eventId);
        if (!event) throw new Error(`Booking ${booking.id} points to a missing event`);
        const { id, code, name, venue, category, startsAt } = event;
        return { ...booking, event: { id, code, name, venue, category, startsAt } };
      }),
    );
  }

  async create(data: NewBooking): Promise<Booking> {
    const booking: Booking = { id: randomUUID(), status: 'confirmed', ...data };
    this.bookings.push(booking);
    return { ...booking };
  }

  async markCancelled(id: string): Promise<boolean> {
    const booking = this.bookings.find((candidate) => candidate.id === id);
    if (!booking || booking.status !== 'confirmed') return false;
    booking.status = 'cancelled';
    return true;
  }
}
