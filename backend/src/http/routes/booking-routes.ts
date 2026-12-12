import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/booking-controller';

/** Booking routes. Each one requires a logged-in user. */
export function createBookingRouter(controller: BookingController, authenticate: RequestHandler): Router {
  const router = Router();
  router.post('/events/:id/book', authenticate, controller.book);
  router.get('/bookings/me', authenticate, controller.listMine);
  router.post('/bookings/:id/cancel', authenticate, controller.cancel);
  return router;
}
