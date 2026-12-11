import { createBookingFixture } from '../../support/booking-fixture';

describe('BookingService.bookTickets - ticket count rule', () => {
  let fixture: ReturnType<typeof createBookingFixture>;

  beforeEach(() => {
    fixture = createBookingFixture();
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects %p because tickets must be a whole number of at least 1',
    async (tickets) => {
      const event = await fixture.addEvent({ seatsAvailable: 10 });

      await expect(fixture.service.bookTickets('user-1', event.id, tickets)).rejects.toMatchObject({
        code: 'INVALID_TICKET_COUNT',
      });
      expect(await fixture.seatsOf(event.id)).toBe(10);
      expect(fixture.bookings.bookings).toEqual([]);
    },
  );

  it('accepts exactly 1 ticket', async () => {
    const event = await fixture.addEvent({ seatsAvailable: 10 });

    const booking = await fixture.service.bookTickets('user-1', event.id, 1);

    expect(booking.tickets).toBe(1);
  });
});
