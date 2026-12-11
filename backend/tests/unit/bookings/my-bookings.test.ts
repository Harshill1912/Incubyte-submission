import { createBookingFixture } from '../../support/booking-fixture';
import { daysFromNow } from '../../support/builders';

describe('BookingService.listUserBookings', () => {
  let fixture: ReturnType<typeof createBookingFixture>;

  beforeEach(() => {
    fixture = createBookingFixture();
  });

  it('returns only the bookings of that user', async () => {
    const event = await fixture.addEvent();
    const mine = await fixture.service.bookTickets('user-1', event.id, 2);
    await fixture.service.bookTickets('user-2', event.id, 1);

    const bookings = await fixture.service.listUserBookings('user-1');

    expect(bookings.map((booking) => booking.id)).toEqual([mine.id]);
  });

  it('includes the event details needed to display the booking', async () => {
    const event = await fixture.addEvent({ code: 'JAZZ', name: 'Jazz Evening', venue: 'Town Hall' });
    await fixture.service.bookTickets('user-1', event.id, 2);

    const [booking] = await fixture.service.listUserBookings('user-1');

    expect(booking.event).toEqual({
      id: event.id,
      code: 'JAZZ',
      name: 'Jazz Evening',
      venue: 'Town Hall',
      category: event.category,
      startsAt: event.startsAt,
    });
  });

  it('lists the newest booking first', async () => {
    const event = await fixture.addEvent();
    const first = await fixture.service.bookTickets('user-1', event.id, 1);
    fixture.clock.set(daysFromNow(1));
    const second = await fixture.service.bookTickets('user-1', event.id, 1);

    const bookings = await fixture.service.listUserBookings('user-1');

    expect(bookings.map((booking) => booking.id)).toEqual([second.id, first.id]);
  });

  it('returns an empty list for a user without bookings', async () => {
    expect(await fixture.service.listUserBookings('user-1')).toEqual([]);
  });
});
