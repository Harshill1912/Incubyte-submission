import {
  api,
  bearer,
  createEvent,
  daysFromToday,
  insertEvent,
  loginAsAdmin,
  prisma,
  registerUser,
  resetDatabase,
} from './support/test-app';

describe('Bookings API', () => {
  let adminToken: string;
  let user: { id: string; token: string };

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await loginAsAdmin();
    user = await registerUser('Asha');
  });
  afterAll(() => prisma.$disconnect());

  const seatsOf = async (eventId: string) =>
    (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;

  const book = (eventId: string, tickets: unknown, token = user.token) =>
    api().post(`/api/events/${eventId}/book`).set(bearer(token)).send({ tickets });

  describe('POST /api/events/:id/book', () => {
    it('stores a confirmed booking and decreases the seats available', async () => {
      const event = await createEvent(adminToken, { ticketPricePaise: 50_000, seatsAvailable: 10 });

      const response = await book(event.id, 2);

      expect(response.status).toBe(201);
      expect(response.body.booking).toMatchObject({
        id: expect.any(String),
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPricePaise: 100_000,
        status: 'confirmed',
        bookedAt: expect.any(String),
      });
      expect(await seatsOf(event.id)).toBe(8);
      expect(await prisma.booking.count()).toBe(1);
    });

    it('requires a logged-in user', async () => {
      const event = await createEvent(adminToken);

      const response = await api().post(`/api/events/${event.id}/book`).send({ tickets: 1 });

      expect(response.status).toBe(401);
    });

    it.each([0, -2, 1.5])('rejects %p tickets with 400 and leaves the seats unchanged', async (tickets) => {
      const event = await createEvent(adminToken, { seatsAvailable: 10 });

      const response = await book(event.id, tickets);

      expect(response.status).toBe(400);
      expect(response.body.error).toMatchObject({
        code: 'INVALID_TICKET_COUNT',
        message: 'The number of tickets must be a whole number of at least 1.',
      });
      expect(await seatsOf(event.id)).toBe(10);
      expect(await prisma.booking.count()).toBe(0);
    });

    it.each([['"2" as text', '2'], ['a missing value', undefined]])(
      'rejects %s with 400',
      async (_label, tickets) => {
        const event = await createEvent(adminToken, { seatsAvailable: 10 });

        const response = await book(event.id, tickets);

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
        expect(await seatsOf(event.id)).toBe(10);
      },
    );

    it('rejects more tickets than seats available with 409 and leaves the seats unchanged', async () => {
      const event = await createEvent(adminToken, { seatsAvailable: 3 });

      const response = await book(event.id, 4);

      expect(response.status).toBe(409);
      expect(response.body.error).toMatchObject({
        code: 'INSUFFICIENT_SEATS',
        message: 'Cannot book 4 ticket(s): only 3 seat(s) available.',
      });
      expect(await seatsOf(event.id)).toBe(3);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('rejects an event that has already started with 409', async () => {
      const event = await insertEvent({ startsAt: daysFromToday(-1), seatsAvailable: 10 });

      const response = await book(event.id, 1);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('answers 404 for an unknown event', async () => {
      const response = await book('no-such-event', 1);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    });
  });

  describe('GET /api/bookings/me', () => {
    it('lists only the bookings of the logged-in user, with event details', async () => {
      const event = await createEvent(adminToken, { name: 'Rock Fest', venue: 'Riverfront Arena' });
      const other = await registerUser('Ravi');
      await book(event.id, 2);
      await book(event.id, 5, other.token);

      const response = await api().get('/api/bookings/me').set(bearer(user.token));

      expect(response.status).toBe(200);
      expect(response.body.bookings).toHaveLength(1);
      expect(response.body.bookings[0]).toMatchObject({
        tickets: 2,
        status: 'confirmed',
        event: { id: event.id, code: 'ROCK-26', name: 'Rock Fest', venue: 'Riverfront Arena' },
      });
    });

    it('requires a logged-in user', async () => {
      const response = await api().get('/api/bookings/me');

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    const cancel = (bookingId: string, token = user.token) =>
      api().post(`/api/bookings/${bookingId}/cancel`).set(bearer(token));

    it('marks the booking as cancelled and returns its tickets to the seats available', async () => {
      const event = await createEvent(adminToken, { seatsAvailable: 10 });
      const bookingId = (await book(event.id, 4)).body.booking.id;
      expect(await seatsOf(event.id)).toBe(6);

      const response = await cancel(bookingId);

      expect(response.status).toBe(200);
      expect(response.body.booking).toMatchObject({ id: bookingId, status: 'cancelled' });
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('forbids cancelling a booking made by another user with 403', async () => {
      const event = await createEvent(adminToken, { seatsAvailable: 10 });
      const bookingId = (await book(event.id, 4)).body.booking.id;
      const other = await registerUser('Ravi');

      const response = await cancel(bookingId, other.token);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('NOT_BOOKING_OWNER');
      expect(await seatsOf(event.id)).toBe(6);
    });

    it('does not even let an admin cancel someone else\'s booking', async () => {
      const event = await createEvent(adminToken, { seatsAvailable: 10 });
      const bookingId = (await book(event.id, 1)).body.booking.id;

      const response = await cancel(bookingId, adminToken);

      expect(response.status).toBe(403);
    });

    it('rejects cancelling twice with 409 and returns the seats only once', async () => {
      const event = await createEvent(adminToken, { seatsAvailable: 10 });
      const bookingId = (await book(event.id, 4)).body.booking.id;
      await cancel(bookingId);

      const response = await cancel(bookingId);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('rejects cancelling after the event has started with 409', async () => {
      const event = await insertEvent({ startsAt: daysFromToday(-1), seatsAvailable: 6 });
      const booking = await prisma.booking.create({
        data: { userId: user.id, eventId: event.id, tickets: 4, totalPricePaise: 200_000, bookedAt: new Date(daysFromToday(-3)) },
      });

      const response = await cancel(booking.id);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
      expect(await seatsOf(event.id)).toBe(6);
    });

    it('answers 404 for an unknown booking', async () => {
      const response = await cancel('no-such-booking');

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('BOOKING_NOT_FOUND');
    });
  });

  describe('DELETE /api/events/:id for an event with bookings', () => {
    it('is rejected with 409 so that booking history is kept', async () => {
      const event = await createEvent(adminToken);
      await book(event.id, 1);

      const response = await api().delete(`/api/events/${event.id}`).set(bearer(adminToken));

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_HAS_BOOKINGS');
      expect(await prisma.event.count()).toBe(1);
    });
  });
});
