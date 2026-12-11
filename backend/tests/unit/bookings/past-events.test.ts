import { createBookingFixture } from '../../support/booking-fixture';
import { daysFromNow, NOW } from '../../support/builders';

describe('BookingService.bookTickets - no past events', () => {
  let fixture: ReturnType<typeof createBookingFixture>;

  beforeEach(() => {
    fixture = createBookingFixture();
  });

  it('rejects an event whose date and time have passed, leaving seats unchanged', async () => {
    const event = await fixture.addEvent({ startsAt: daysFromNow(-1), seatsAvailable: 10 });

    await expect(fixture.service.bookTickets('user-1', event.id, 1)).rejects.toMatchObject({
      code: 'EVENT_ALREADY_STARTED',
    });
    expect(await fixture.seatsOf(event.id)).toBe(10);
    expect(fixture.bookings.bookings).toEqual([]);
  });

  it('rejects an event that starts at exactly this moment', async () => {
    const event = await fixture.addEvent({ startsAt: NOW });

    await expect(fixture.service.bookTickets('user-1', event.id, 1)).rejects.toMatchObject({
      code: 'EVENT_ALREADY_STARTED',
    });
  });

  it('allows an event that starts one second from now', async () => {
    const event = await fixture.addEvent({ startsAt: new Date(NOW.getTime() + 1000) });

    await expect(fixture.service.bookTickets('user-1', event.id, 1)).resolves.toMatchObject({
      status: 'confirmed',
    });
  });

  it('follows the clock: an event stops being bookable once its start time passes', async () => {
    const event = await fixture.addEvent({ startsAt: daysFromNow(1) });

    fixture.clock.set(daysFromNow(2));

    await expect(fixture.service.bookTickets('user-1', event.id, 1)).rejects.toMatchObject({
      code: 'EVENT_ALREADY_STARTED',
    });
  });
});
