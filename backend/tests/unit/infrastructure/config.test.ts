import { loadConfig } from '../../../src/config';

describe('loadConfig', () => {
  const required = { DATABASE_URL: 'postgresql://localhost/db', JWT_SECRET: 'a-secret' };

  it('reads the settings from the environment', () => {
    const config = loadConfig({
      ...required,
      PORT: '4000',
      JWT_EXPIRES_IN_SECONDS: '600',
      BCRYPT_COST: '12',
      CORS_ORIGIN: 'https://tickets.example.com',
    });

    expect(config).toEqual({
      port: 4000,
      databaseUrl: 'postgresql://localhost/db',
      jwtSecret: 'a-secret',
      jwtExpiresInSeconds: 600,
      bcryptCost: 12,
      corsOrigin: 'https://tickets.example.com',
    });
  });

  it('uses sensible defaults for the optional settings', () => {
    expect(loadConfig(required)).toMatchObject({
      port: 3000,
      jwtExpiresInSeconds: 7200,
      bcryptCost: 10,
      corsOrigin: 'http://localhost:5173',
    });
  });

  it.each(['DATABASE_URL', 'JWT_SECRET'])('refuses to start without %s', (name) => {
    const env = { ...required, [name]: '' };

    expect(() => loadConfig(env)).toThrow(`Missing required environment variable ${name}`);
  });

  it('refuses a setting that should be a number but is not', () => {
    expect(() => loadConfig({ ...required, PORT: 'abc' })).toThrow('PORT must be a whole number');
  });
});
