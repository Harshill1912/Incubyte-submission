import { PrismaClient } from '@prisma/client';
import { BookingTransaction, TransactionRunner } from '../../repositories/transaction-runner';
import { PrismaBookingRepository } from './prisma-booking-repository';
import { PrismaEventRepository } from './prisma-event-repository';

/**
 * Runs the work inside one database transaction. The repositories handed to the work use the
 * transaction's connection, so if the work throws, PostgreSQL rolls back everything it did.
 */
export class PrismaTransactionRunner implements TransactionRunner {
  constructor(private readonly prisma: PrismaClient) {}

  run<T>(work: (tx: BookingTransaction) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) =>
      work({
        events: new PrismaEventRepository(tx),
        bookings: new PrismaBookingRepository(tx),
      }),
    );
  }
}
