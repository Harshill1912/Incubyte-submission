import { Event, EventCategory } from '../domain/event';

/** The fields an admin can edit. Seats are changed only by booking, cancelling or add-seats. */
export interface EventDetails {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPricePaise: number;
}

export interface NewEvent extends EventDetails {
  seatsAvailable: number;
}

/** An event with bookings is never deleted, so that booking history is not lost. */
export type DeleteEventResult = 'deleted' | 'not_found' | 'has_bookings';

export interface EventReader {
  findById(id: string): Promise<Event | null>;
  findByCode(code: string): Promise<Event | null>;
  /** All events, soonest first. */
  findAll(): Promise<Event[]>;
  /** Events that start after the given moment, soonest first. */
  findStartingAfter(moment: Date): Promise<Event[]>;
}

export interface EventWriter {
  create(data: NewEvent): Promise<Event>;
  /** Returns the updated event, or null when the id does not exist. */
  update(id: string, details: EventDetails): Promise<Event | null>;
  delete(id: string): Promise<DeleteEventResult>;
  /** Returns the updated event, or null when the id does not exist. */
  addSeats(id: string, seats: number): Promise<Event | null>;
}

/** Moves seats in and out of an event. These are the only operations that bookings need. */
export interface SeatInventory {
  /**
   * Takes `tickets` seats from the event in one atomic step: the seats are only decreased
   * if enough are available at that very moment. Returns the updated event, or null when
   * there were not enough seats (or no such event) - in that case nothing changes.
   */
  reserveSeats(eventId: string, tickets: number): Promise<Event | null>;
  /** Gives seats back to the event (used when a booking is cancelled). */
  releaseSeats(eventId: string, tickets: number): Promise<void>;
}
