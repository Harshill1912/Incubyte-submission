import { Request, Response } from 'express';
import { BookingService } from '../../services/booking-service';
import { currentUser } from '../middleware/authenticate';
import { bookTicketsSchema } from '../schemas/booking-schemas';
import { parse } from '../validation';

/** Translates HTTP requests into BookingService calls. Contains no business rules. */
export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const { tickets } = parse(bookTicketsSchema, req.body);
    const booking = await this.bookings.bookTickets(currentUser(req).userId, String(req.params.id), tickets);
    res.status(201).json({ booking });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    res.json({ bookings: await this.bookings.listUserBookings(currentUser(req).userId) });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    const booking = await this.bookings.cancelBooking(currentUser(req).userId, String(req.params.id));
    res.json({ booking });
  };
}
