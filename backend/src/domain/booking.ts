export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** Ticket price at the time of booking multiplied by the number of tickets, in paise. */
  totalPricePaise: number;
  bookedAt: Date;
  status: BookingStatus;
}

/** Business rule: the number of tickets must be a whole number of at least 1. */
export function isValidTicketCount(tickets: number): boolean {
  return Number.isInteger(tickets) && tickets >= 1;
}
