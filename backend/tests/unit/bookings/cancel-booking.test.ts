import { Booking } from '../../../src/domain/booking';
import { Event } from '../../../src/domain/event';
import { createBookingFixture } from '../../support/booking-fixture';
import { daysFromNow } from '../../support/builders';

describe('BookingService.cancelBooking', () => {
  let fixture: ReturnType<typeof createBookingFixture>;
  let event: Event;
  let booking: Booking;

  beforeEach(async () => {
    fixture = createBookingFixture();
    event = await fixture.addEvent({ startsAt: daysFromNow(5), seatsAvailable: 10 });
    booking = await fixture.service.bookTickets('user-1', event.id, 3);
  });

  it('marks the booking as cancelled', async () => {
    const cancelled = await fixture.service.cancelBooking('user-1', booking.id);

    expect(cancelled).toMatchObject({ id: booking.id, status: 'cancelled' });
    expect((await fixture.bookings.findById(booking.id))?.status).toBe('cancelled');
  });

  it('returns the tickets to the seats available', async () => {
    expect(await fixture.seatsOf(event.id)).toBe(7);

    await fixture.service.cancelBooking('user-1', booking.id);

    expect(await fixture.seatsOf(event.id)).toBe(10);
  });

  it('only lets the user who made the booking cancel it', async () => {
    await expect(fixture.service.cancelBooking('user-2', booking.id)).rejects.toMatchObject({
      code: 'NOT_BOOKING_OWNER',
    });
    expect((await fixture.bookings.findById(booking.id))?.status).toBe('confirmed');
    expect(await fixture.seatsOf(event.id)).toBe(7);
  });

  it('cannot be done once the event has started', async () => {
    fixture.clock.set(event.startsAt);

    await expect(fixture.service.cancelBooking('user-1', booking.id)).rejects.toMatchObject({
      code: 'EVENT_ALREADY_STARTED',
    });
    expect((await fixture.bookings.findById(booking.id))?.status).toBe('confirmed');
    expect(await fixture.seatsOf(event.id)).toBe(7);
  });

  it('cannot be done twice, and the seats are returned only once', async () => {
    await fixture.service.cancelBooking('user-1', booking.id);

    await expect(fixture.service.cancelBooking('user-1', booking.id)).rejects.toMatchObject({
      code: 'BOOKING_ALREADY_CANCELLED',
    });
    expect(await fixture.seatsOf(event.id)).toBe(10);
  });

  it('fails with BOOKING_NOT_FOUND for an unknown booking', async () => {
    await expect(fixture.service.cancelBooking('user-1', 'no-such-booking')).rejects.toMatchObject({
      code: 'BOOKING_NOT_FOUND',
    });
  });
});
