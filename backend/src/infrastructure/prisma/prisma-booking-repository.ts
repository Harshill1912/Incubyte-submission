import { Booking } from '../../domain/booking';
import { BookingReader, BookingWithEvent, BookingWriter, NewBooking } from '../../repositories/booking-repository';
import { PrismaDb } from './prisma-db';

export class PrismaBookingRepository implements BookingReader, BookingWriter {
  constructor(private readonly db: PrismaDb) {}

  findById(id: string): Promise<Booking | null> {
    return this.db.booking.findUnique({ where: { id } });
  }

  findByUser(userId: string): Promise<BookingWithEvent[]> {
    return this.db.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      include: {
        event: { select: { id: true, code: true, name: true, venue: true, category: true, startsAt: true } },
      },
    });
  }

  create(data: NewBooking): Promise<Booking> {
    return this.db.booking.create({ data: { ...data, status: 'confirmed' } });
  }

  async markCancelled(id: string): Promise<boolean> {
    // The status check is part of the UPDATE itself, so of two cancellations arriving at the
    // same moment only one can change the row; the other one sees count = 0.
    const { count } = await this.db.booking.updateMany({
      where: { id, status: 'confirmed' },
      data: { status: 'cancelled' },
    });
    return count === 1;
  }
}
