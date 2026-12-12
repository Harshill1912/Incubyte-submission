import type { Booking, EventItem } from '../api/types';

/** Why an event cannot be booked right now, or null when it can. */
export type BookingBlocker = 'started' | 'sold_out' | null;

/**
 * The same rules the backend enforces, used here only to disable buttons early.
 * The backend stays the source of truth and re-checks every request.
 */
export function bookingBlocker(event: Pick<EventItem, 'startsAt' | 'seatsAvailable'>, now: Date): BookingBlocker {
  if (new Date(event.startsAt).getTime() <= now.getTime()) return 'started';
  if (event.seatsAvailable < 1) return 'sold_out';
  return null;
}

/** A booking can be cancelled while it is confirmed and its event has not started. */
export function canCancel(booking: Pick<Booking, 'status' | 'event'>, now: Date): boolean {
  return booking.status === 'confirmed' && new Date(booking.event.startsAt).getTime() > now.getTime();
}
