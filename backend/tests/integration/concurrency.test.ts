import { api, bearer, createEvent, loginAsAdmin, prisma, registerUser, resetDatabase } from './support/test-app';

/**
 * These tests fire many requests at the same moment. They prove that the seat count stays
 * correct even when users race each other - the database must never sell a seat twice.
 */
describe('Booking under concurrency', () => {
  let adminToken: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await loginAsAdmin();
  });
  afterAll(() => prisma.$disconnect());

  const registerUsers = (count: number) => Promise.all(Array.from({ length: count }, () => registerUser()));

  it('lets only one of many users take the last seat', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 1 });
    const users = await registerUsers(10);

    const responses = await Promise.all(
      users.map((user) => api().post(`/api/events/${event.id}/book`).set(bearer(user.token)).send({ tickets: 1 })),
    );

    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(1);
    expect(statuses.filter((status) => status === 409)).toHaveLength(9);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: event.id, status: 'confirmed' } })).toBe(1);
  });

  it('never sells more tickets than there are seats', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });
    const users = await registerUsers(8);

    // 8 users want 3 tickets each (24 in total) but only 10 seats exist: 3 bookings fit.
    const responses = await Promise.all(
      users.map((user) => api().post(`/api/events/${event.id}/book`).set(bearer(user.token)).send({ tickets: 3 })),
    );

    expect(responses.filter((response) => response.status === 201)).toHaveLength(3);
    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    const sold = await prisma.booking.aggregate({ where: { eventId: event.id }, _sum: { tickets: true } });
    expect(stored.seatsAvailable).toBe(1);
    expect(sold._sum.tickets).toBe(9);
  });

  it('returns the seats only once when the same booking is cancelled many times at once', async () => {
    const event = await createEvent(adminToken, { seatsAvailable: 10 });
    const user = await registerUser();
    const booking = await api().post(`/api/events/${event.id}/book`).set(bearer(user.token)).send({ tickets: 4 });

    const responses = await Promise.all(
      Array.from({ length: 6 }, () =>
        api().post(`/api/bookings/${booking.body.booking.id}/cancel`).set(bearer(user.token)),
      ),
    );

    expect(responses.filter((response) => response.status === 200)).toHaveLength(1);
    expect(responses.filter((response) => response.status === 409)).toHaveLength(5);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(10);
  });
});
