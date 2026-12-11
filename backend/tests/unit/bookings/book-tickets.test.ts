import { createBookingFixture } from '../../support/booking-fixture';
import { NOW } from '../../support/builders';

describe('BookingService.bookTickets', () => {
  let fixture: ReturnType<typeof createBookingFixture>;

  beforeEach(() => {
    fixture = createBookingFixture();
  });

  it('stores a confirmed booking with the user, event, tickets and booking time', async () => {
    const event = await fixture.addEvent();

    const booking = await fixture.service.bookTickets('user-1', event.id, 2);

    expect(booking).toMatchObject({
      userId: 'user-1',
      eventId: event.id,
      tickets: 2,
      status: 'confirmed',
      bookedAt: NOW,
    });
    expect(fixture.bookings.bookings).toEqual([booking]);
  });

  it('charges the ticket price multiplied by the number of tickets', async () => {
    const event = await fixture.addEvent({ ticketPricePaise: 49_950 });

    const booking = await fixture.service.bookTickets('user-1', event.id, 3);

    expect(booking.totalPricePaise).toBe(149_850);
  });

  it('keeps the price paid even if the ticket price changes later', async () => {
    const event = await fixture.addEvent({ ticketPricePaise: 50_000 });
    const booking = await fixture.service.bookTickets('user-1', event.id, 2);

    await fixture.events.update(event.id, { ...event, ticketPricePaise: 99_000 });

    expect((await fixture.bookings.findById(booking.id))?.totalPricePaise).toBe(100_000);
  });

  it('decreases the seats available by the number of tickets', async () => {
    const event = await fixture.addEvent({ seatsAvailable: 10 });

    await fixture.service.bookTickets('user-1', event.id, 4);

    expect(await fixture.seatsOf(event.id)).toBe(6);
  });

  it('allows booking every remaining seat', async () => {
    const event = await fixture.addEvent({ seatsAvailable: 5 });

    await fixture.service.bookTickets('user-1', event.id, 5);

    expect(await fixture.seatsOf(event.id)).toBe(0);
  });

  it('rejects more tickets than seats available and leaves the seats unchanged', async () => {
    const event = await fixture.addEvent({ seatsAvailable: 3 });

    await expect(fixture.service.bookTickets('user-1', event.id, 4)).rejects.toMatchObject({
      code: 'INSUFFICIENT_SEATS',
    });
    expect(await fixture.seatsOf(event.id)).toBe(3);
    expect(fixture.bookings.bookings).toEqual([]);
  });

  it('rejects booking a sold-out event', async () => {
    const event = await fixture.addEvent({ seatsAvailable: 0 });

    await expect(fixture.service.bookTickets('user-1', event.id, 1)).rejects.toMatchObject({
      code: 'INSUFFICIENT_SEATS',
    });
  });

  it('fails with EVENT_NOT_FOUND for an unknown event', async () => {
    await expect(fixture.service.bookTickets('user-1', 'no-such-event', 1)).rejects.toMatchObject({
      code: 'EVENT_NOT_FOUND',
    });
  });
});
