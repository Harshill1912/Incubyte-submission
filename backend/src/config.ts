import { AppConfig } from './composition-root';

export interface Config extends AppConfig {
  port: number;
  databaseUrl: string;
}

type Env = Record<string, string | undefined>;

/**
 * Reads every setting from environment variables in one place and fails fast with a clear
 * message when something required is missing - better than a confusing error later.
 */
export function loadConfig(env: Env = process.env): Config {
  return {
    port: wholeNumber(env, 'PORT', 3000),
    databaseUrl: required(env, 'DATABASE_URL'),
    jwtSecret: required(env, 'JWT_SECRET'),
    jwtExpiresInSeconds: wholeNumber(env, 'JWT_EXPIRES_IN_SECONDS', 7200),
    bcryptCost: wholeNumber(env, 'BCRYPT_COST', 10),
    corsOrigin: env.CORS_ORIGIN || 'http://localhost:5173',
  };
}

function required(env: Env, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

function wholeNumber(env: Env, name: string, fallback: number): number {
  const value = env[name];
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw new Error(`${name} must be a whole number, but it is "${value}".`);
  }
  return parsed;
}
