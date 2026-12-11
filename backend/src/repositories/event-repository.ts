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
  /** Returns false when the id does not exist. */
  delete(id: string): Promise<boolean>;
  /** Returns the updated event, or null when the id does not exist. */
  addSeats(id: string, seats: number): Promise<Event | null>;
}
