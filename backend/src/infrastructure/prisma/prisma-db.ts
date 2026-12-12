import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Either the normal Prisma client or the client of a running transaction.
 * Repositories accept both, so the same repository code works inside and outside a transaction.
 */
export type PrismaDb = PrismaClient | Prisma.TransactionClient;

/** Prisma reports a broken unique constraint with the code P2002. */
export function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
