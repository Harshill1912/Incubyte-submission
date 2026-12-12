/**
 * Two Jest projects:
 *  - unit: fast tests of the business rules, using in-memory fakes (no database)
 *  - integration: HTTP tests with supertest against a real PostgreSQL test database
 */
const base = {
  preset: 'ts-jest',
  testEnvironment: 'node',
};

module.exports = {
  projects: [
    {
      ...base,
      displayName: 'unit',
      testMatch: ['<rootDir>/tests/unit/**/*.test.ts'],
    },
    {
      ...base,
      displayName: 'integration',
      testMatch: ['<rootDir>/tests/integration/**/*.test.ts'],
      globalSetup: '<rootDir>/tests/integration/support/global-setup.ts',
      setupFiles: ['<rootDir>/tests/integration/support/test-env.ts'],
    },
  ],
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/scripts/**'],
  coverageDirectory: 'coverage',
};
