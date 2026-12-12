import { execSync } from 'child_process';
import path from 'path';
import { TEST_DATABASE_URL } from './test-env';

/** Runs once before the integration tests: brings the test database schema up to date. */
export default function globalSetup(): void {
  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '../../..'),
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}
