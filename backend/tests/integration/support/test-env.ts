import 'dotenv/config';

/**
 * Integration tests always talk to the separate test database (the `db-test` container),
 * never to the development database.
 */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://tickets:tickets@localhost:15433/tickets_test?schema=public';

process.env.DATABASE_URL = TEST_DATABASE_URL;
