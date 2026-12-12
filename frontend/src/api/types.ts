/** The shapes of the JSON the backend sends and receives. */

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** ISO 8601 date-time. */
  startsAt: string;
  /** Price of one ticket in paise (100 paise = 1 rupee). */
  ticketPricePaise: number;
  seatsAvailable: number;
}

/** What an admin sends to create an event. Updating uses the same fields without the seats. */
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPricePaise: number;
  seatsAvailable?: number;
}

export interface EventSearch {
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateFrom?: string;
  dateTo?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPricePaise: number;
  bookedAt: string;
  status: BookingStatus;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface AuthResult {
  user: User;
  token: string;
}
