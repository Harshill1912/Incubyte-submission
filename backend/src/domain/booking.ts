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
