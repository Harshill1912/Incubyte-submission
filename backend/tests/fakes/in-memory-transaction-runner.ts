import { BookingTransaction, TransactionRunner } from '../../src/repositories/transaction-runner';
import { InMemoryBookingRepository } from './in-memory-booking-repository';
import { InMemoryEventRepository } from './in-memory-event-repository';

/**
 * Test double for a database transaction: if the work throws, every change it made to the
 * in-memory events and bookings is undone, like a ROLLBACK.
 */
export class InMemoryTransactionRunner implements TransactionRunner {
  constructor(
    private readonly events: InMemoryEventRepository,
    private readonly bookings: InMemoryBookingRepository,
  ) {}

  async run<T>(work: (tx: BookingTransaction) => Promise<T>): Promise<T> {
    const eventsBefore = this.events.events.map((event) => ({ ...event }));
    const bookingsBefore = this.bookings.bookings.map((booking) => ({ ...booking }));
    try {
      return await work({ events: this.events, bookings: this.bookings });
    } catch (error) {
      this.events.events = eventsBefore;
      this.bookings.bookings = bookingsBefore;
      throw error;
    }
  }
}
