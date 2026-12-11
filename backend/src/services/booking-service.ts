import { Booking, isValidTicketCount } from '../domain/booking';
import {
  EventAlreadyStartedError,
  EventNotFoundError,
  InsufficientSeatsError,
  InvalidTicketCountError,
} from '../domain/errors';
import { hasStarted } from '../domain/event';
import { BookingReader, BookingWithEvent } from '../repositories/booking-repository';
import { TransactionRunner } from '../repositories/transaction-runner';
import { Clock } from './ports/clock';

export class BookingService {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly bookings: BookingReader,
    private readonly clock: Clock,
  ) {}

  /**
   * Books tickets for an event. Taking the seats and storing the booking happen in one
   * transaction, so either both happen or neither does.
   */
  async bookTickets(userId: string, eventId: string, tickets: number): Promise<Booking> {
    if (!isValidTicketCount(tickets)) {
      throw new InvalidTicketCountError();
    }
    const now = this.clock.now();

    return this.transactions.run(async ({ events, bookings }) => {
      const event = await events.findById(eventId);
      if (!event) {
        throw new EventNotFoundError();
      }
      if (hasStarted(event, now)) {
        throw new EventAlreadyStartedError();
      }

      const reserved = await events.reserveSeats(eventId, tickets);
      if (!reserved) {
        throw new InsufficientSeatsError(tickets, event.seatsAvailable);
      }

      return bookings.create({
        userId,
        eventId,
        tickets,
        totalPricePaise: reserved.ticketPricePaise * tickets,
        bookedAt: now,
      });
    });
  }

  /** The user's own bookings with their event details, newest first. */
  async listUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.findByUser(userId);
  }
}
