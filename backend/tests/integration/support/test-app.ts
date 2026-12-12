import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { buildApplication } from '../../../src/composition-root';
import { BcryptPasswordHasher } from '../../../src/infrastructure/bcrypt-password-hasher';

/** The real application, wired exactly like production but pointed at the test database. */
export const prisma = new PrismaClient();

const BCRYPT_COST_FOR_TESTS = 4; // low cost keeps the tests fast

export const app = buildApplication(
  {
    jwtSecret: 'integration-test-secret',
    jwtExpiresInSeconds: 3600,
    bcryptCost: BCRYPT_COST_FOR_TESTS,
    corsOrigin: '*',
  },
  prisma,
);

export const api = () => request(app);

/** Empties every table so each test starts from a clean database. */
export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE bookings, events, users CASCADE');
}

export function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

export function daysFromToday(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

let userCounter = 0;

/** Registers a normal user through the API and returns their id and token. */
export async function registerUser(name = 'Test User'): Promise<{ id: string; token: string }> {
  userCounter += 1;
  const response = await api()
    .post('/api/auth/register')
    .send({ name, email: `user${userCounter}-${Date.now()}@example.com`, password: 'password-123' });
  return { id: response.body.user.id, token: response.body.token };
}

/** Admins cannot register through the API, so the test inserts one and logs in. */
export async function loginAsAdmin(): Promise<string> {
  const email = 'admin@example.com';
  const password = 'admin-password-123';
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: 'Admin',
      email,
      role: 'admin',
      passwordHash: await new BcryptPasswordHasher(BCRYPT_COST_FOR_TESTS).hash(password),
    },
  });
  const response = await api().post('/api/auth/login').send({ email, password });
  return response.body.token;
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export function eventPayload(overrides: Partial<EventPayload> = {}): EventPayload {
  return {
    code: 'ROCK-26',
    name: 'Rock Fest',
    venue: 'Riverfront Arena',
    category: 'concert',
    startsAt: daysFromToday(7),
    ticketPricePaise: 50_000,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Creates an event through the API as an admin and returns the stored event. */
export async function createEvent(adminToken: string, overrides: Partial<EventPayload> = {}) {
  const response = await api().post('/api/events').set(bearer(adminToken)).send(eventPayload(overrides));
  if (response.status !== 201) {
    throw new Error(`Could not create event: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.event as EventPayload & { id: string };
}

/** Inserts an event straight into the database, e.g. one that has already started. */
export async function insertEvent(overrides: Partial<EventPayload> = {}) {
  const { startsAt, category, ...rest } = eventPayload(overrides);
  return prisma.event.create({
    data: { ...rest, category: category as 'concert', startsAt: new Date(startsAt) },
  });
}
