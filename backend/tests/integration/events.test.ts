import {
  api,
  bearer,
  createEvent,
  daysFromToday,
  eventPayload,
  insertEvent,
  loginAsAdmin,
  prisma,
  registerUser,
  resetDatabase,
} from './support/test-app';

describe('Events API', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await loginAsAdmin();
    userToken = (await registerUser()).token;
  });
  afterAll(() => prisma.$disconnect());

  describe('authentication', () => {
    it('rejects requests without a token with 401', async () => {
      const response = await api().get('/api/events');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHENTICATED');
    });

    it('rejects requests with an invalid token with 401', async () => {
      const response = await api().get('/api/events').set(bearer('not-a-real-token'));

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/events', () => {
    it('lets an admin add an event', async () => {
      const response = await api().post('/api/events').set(bearer(adminToken)).send(eventPayload());

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({
        id: expect.any(String),
        code: 'ROCK-26',
        name: 'Rock Fest',
        venue: 'Riverfront Arena',
        category: 'concert',
        ticketPricePaise: 50_000,
        seatsAvailable: 100,
      });
      expect(await prisma.event.count()).toBe(1);
    });

    it('forbids normal users with 403', async () => {
      const response = await api().post('/api/events').set(bearer(userToken)).send(eventPayload());

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(await prisma.event.count()).toBe(0);
    });

    it('rejects an event code that already exists with 409 and a clear error', async () => {
      await createEvent(adminToken, { code: 'ROCK-26' });

      const response = await api()
        .post('/api/events')
        .set(bearer(adminToken))
        .send(eventPayload({ code: 'rock-26', name: 'Copy' }));

      expect(response.status).toBe(409);
      expect(response.body.error).toMatchObject({
        code: 'EVENT_CODE_TAKEN',
        message: 'An event with the code ROCK-26 already exists.',
      });
      expect(await prisma.event.count()).toBe(1);
    });

    it.each([
      ['an unknown category', { category: 'opera' }],
      ['a negative price', { ticketPricePaise: -1 }],
      ['a price with decimals', { ticketPricePaise: 10.5 }],
      ['negative seats', { seatsAvailable: -5 }],
      ['a date that is not ISO 8601', { startsAt: 'next friday' }],
      ['an empty code', { code: '  ' }],
    ])('rejects %s with 400', async (_label, overrides) => {
      const response = await api()
        .post('/api/events')
        .set(bearer(adminToken))
        .send(eventPayload(overrides as never));

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details[0]).toEqual({ field: expect.any(String), message: expect.any(String) });
    });
  });

  describe('GET /api/events', () => {
    it('lists upcoming events only, soonest first', async () => {
      await createEvent(adminToken, { code: 'LATER', startsAt: daysFromToday(30) });
      await createEvent(adminToken, { code: 'SOON', startsAt: daysFromToday(2) });
      await insertEvent({ code: 'PAST', startsAt: daysFromToday(-1) });

      const response = await api().get('/api/events').set(bearer(userToken));

      expect(response.status).toBe(200);
      expect(response.body.events.map((event: { code: string }) => event.code)).toEqual(['SOON', 'LATER']);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent(adminToken, {
        code: 'JAZZ', name: 'Jazz Evening', venue: 'Town Hall', category: 'concert',
        startsAt: daysFromToday(5), ticketPricePaise: 40_000,
      });
      await createEvent(adminToken, {
        code: 'DEVCON', name: 'Developer Conference', venue: 'Expo Centre', category: 'conference',
        startsAt: daysFromToday(10), ticketPricePaise: 250_000,
      });
      await createEvent(adminToken, {
        code: 'FINAL', name: 'Cricket Final', venue: 'City Stadium', category: 'sports',
        startsAt: daysFromToday(20), ticketPricePaise: 120_000,
      });
    });

    const search = async (query: Record<string, string | number>) => {
      const response = await api().get('/api/events/search').query(query).set(bearer(userToken));
      expect(response.status).toBe(200);
      return response.body.events.map((event: { code: string }) => event.code);
    };

    it('finds events by name', async () => {
      expect(await search({ name: 'jazz' })).toEqual(['JAZZ']);
    });

    it('finds events by venue', async () => {
      expect(await search({ venue: 'stadium' })).toEqual(['FINAL']);
    });

    it('finds events by category', async () => {
      expect(await search({ category: 'conference' })).toEqual(['DEVCON']);
    });

    it('finds events by date range', async () => {
      expect(await search({ dateFrom: daysFromToday(8), dateTo: daysFromToday(25) })).toEqual(['DEVCON', 'FINAL']);
    });

    it('finds events by price range', async () => {
      expect(await search({ minPricePaise: 30_000, maxPricePaise: 150_000 })).toEqual(['JAZZ', 'FINAL']);
    });

    it('combines criteria', async () => {
      expect(await search({ category: 'concert', maxPricePaise: 30_000 })).toEqual([]);
    });

    it('returns everything when no criteria are given', async () => {
      expect(await search({})).toEqual(['JAZZ', 'DEVCON', 'FINAL']);
    });

    it.each([
      ['an unknown category', { category: 'opera' }],
      ['a price that is not a number', { minPricePaise: 'cheap' }],
      ['a date range that ends before it starts', { dateFrom: daysFromToday(9), dateTo: daysFromToday(3) }],
      ['a price range whose maximum is below its minimum', { minPricePaise: 500, maxPricePaise: 100 }],
    ])('rejects %s with 400', async (_label, query) => {
      const response = await api().get('/api/events/search').query(query).set(bearer(userToken));

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/events/:id', () => {
    const { seatsAvailable: _seats, ...details } = eventPayload({
      code: 'ROCK-27',
      name: 'Rock Fest 2027',
      venue: 'New Arena',
      ticketPricePaise: 75_000,
    });

    it('lets an admin update the details', async () => {
      const event = await createEvent(adminToken, { seatsAvailable: 40 });

      const response = await api().put(`/api/events/${event.id}`).set(bearer(adminToken)).send(details);

      expect(response.status).toBe(200);
      expect(response.body.event).toMatchObject({
        id: event.id,
        code: 'ROCK-27',
        name: 'Rock Fest 2027',
        venue: 'New Arena',
        ticketPricePaise: 75_000,
        seatsAvailable: 40,
      });
    });

    it('rejects a code that belongs to another event with 409', async () => {
      const event = await createEvent(adminToken, { code: 'ROCK-26' });
      await createEvent(adminToken, { code: 'JAZZ-01' });

      const response = await api()
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ ...details, code: 'JAZZ-01' });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_CODE_TAKEN');
      expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).code).toBe('ROCK-26');
    });

    it('answers 404 for an unknown event', async () => {
      const response = await api().put('/api/events/no-such-id').set(bearer(adminToken)).send(details);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('forbids normal users with 403', async () => {
      const event = await createEvent(adminToken);

      const response = await api().put(`/api/events/${event.id}`).set(bearer(userToken)).send(details);

      expect(response.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const event = await createEvent(adminToken);

      const response = await api().delete(`/api/events/${event.id}`).set(bearer(adminToken));

      expect(response.status).toBe(204);
      expect(await prisma.event.count()).toBe(0);
    });

    it('answers 404 for an unknown event', async () => {
      const response = await api().delete('/api/events/no-such-id').set(bearer(adminToken));

      expect(response.status).toBe(404);
    });

    it('forbids normal users with 403', async () => {
      const event = await createEvent(adminToken);

      const response = await api().delete(`/api/events/${event.id}`).set(bearer(userToken));

      expect(response.status).toBe(403);
      expect(await prisma.event.count()).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
      const event = await createEvent(adminToken, { seatsAvailable: 10 });

      const response = await api()
        .post(`/api/events/${event.id}/add-seats`)
        .set(bearer(adminToken))
        .send({ seats: 50 });

      expect(response.status).toBe(200);
      expect(response.body.event.seatsAvailable).toBe(60);
    });

    it.each([0, -3, 1.5])('rejects %p seats with 400 and changes nothing', async (seats) => {
      const event = await createEvent(adminToken, { seatsAvailable: 10 });

      const response = await api()
        .post(`/api/events/${event.id}/add-seats`)
        .set(bearer(adminToken))
        .send({ seats });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_SEAT_COUNT');
      expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(10);
    });

    it('forbids normal users with 403', async () => {
      const event = await createEvent(adminToken);

      const response = await api()
        .post(`/api/events/${event.id}/add-seats`)
        .set(bearer(userToken))
        .send({ seats: 5 });

      expect(response.status).toBe(403);
    });
  });
});
