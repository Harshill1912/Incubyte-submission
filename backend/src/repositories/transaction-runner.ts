import { BookingReader, BookingWriter } from './booking-repository';
import { EventReader, SeatInventory } from './event-repository';

/** The repositories available inside one transaction. */
export interface BookingTransaction {
  events: EventReader & SeatInventory;
  bookings: BookingReader & BookingWriter;
}

/**
 * Runs a piece of work "all or nothing": if the work throws, every change it made is undone.
 * Booking and cancelling change two things (seats and the booking), so they must run through this.
 */
export interface TransactionRunner {
  run<T>(work: (tx: BookingTransaction) => Promise<T>): Promise<T>;
}
