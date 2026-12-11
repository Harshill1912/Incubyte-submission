import { Booking } from '../domain/booking';
import { Event } from '../domain/event';

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  totalPricePaise: number;
  bookedAt: Date;
}

/** A booking together with the event details needed to show it to the user. */
export interface BookingWithEvent extends Booking {
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface BookingReader {
  findById(id: string): Promise<Booking | null>;
  /** The user's bookings, newest first. */
  findByUser(userId: string): Promise<BookingWithEvent[]>;
}

export interface BookingWriter {
  /** Stores a new booking with the status "confirmed". */
  create(data: NewBooking): Promise<Booking>;
  /**
   * Changes a confirmed booking to cancelled.
   * Returns false when the booking was not confirmed any more (so it can never be cancelled twice).
   */
  markCancelled(id: string): Promise<boolean>;
}
