import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { BcryptPasswordHasher } from '../infrastructure/bcrypt-password-hasher';

/**
 * Creates the admin account (or resets its password) from ADMIN_NAME, ADMIN_EMAIL and
 * ADMIN_PASSWORD. Registration through the API always creates normal users, so this
 * script is the only way to get an admin. Safe to run more than once.
 *
 *   npm run seed
 */
async function main(): Promise<void> {
  const name = process.env.ADMIN_NAME || 'Admin';
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!email || password.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) in backend/.env first.');
  }

  const prisma = new PrismaClient();
  try {
    const passwordHash = await new BcryptPasswordHasher(Number(process.env.BCRYPT_COST) || 10).hash(password);
    await prisma.user.upsert({
      where: { email },
      update: { name, passwordHash, role: 'admin' },
      create: { name, email, passwordHash, role: 'admin' },
    });
    console.log(`Admin account ready: ${email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
