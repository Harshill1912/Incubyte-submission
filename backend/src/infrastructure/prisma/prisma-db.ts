import { Prisma, PrismaClient } from '@prisma/client';

/**
 * Either the normal Prisma client or the client of a running transaction.
 * Repositories accept both, so the same repository code works inside and outside a transaction.
 */
export type PrismaDb = PrismaClient | Prisma.TransactionClient;

function hasPrismaCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** P2002: a unique index was violated (e.g. the same email or event code twice). */
export function isUniqueConstraintError(error: unknown): boolean {
  return hasPrismaCode(error, 'P2002');
}

/** P2025: the row to update or delete does not exist. */
export function isRecordNotFoundError(error: unknown): boolean {
  return hasPrismaCode(error, 'P2025');
}

/** P2003: a foreign key stopped the change (e.g. deleting an event that has bookings). */
export function isForeignKeyError(error: unknown): boolean {
  return hasPrismaCode(error, 'P2003');
}
