import { EventCodeTakenError } from '../../domain/errors';
import { Event } from '../../domain/event';
import {
  DeleteEventResult,
  EventDetails,
  EventReader,
  EventWriter,
  NewEvent,
  SeatInventory,
} from '../../repositories/event-repository';
import { isForeignKeyError, isRecordNotFoundError, isUniqueConstraintError, PrismaDb } from './prisma-db';

export class PrismaEventRepository implements EventReader, EventWriter, SeatInventory {
  constructor(private readonly db: PrismaDb) {}

  findById(id: string): Promise<Event | null> {
    return this.db.event.findUnique({ where: { id } });
  }

  findByCode(code: string): Promise<Event | null> {
    return this.db.event.findUnique({ where: { code } });
  }

  findAll(): Promise<Event[]> {
    return this.db.event.findMany({ orderBy: { startsAt: 'asc' } });
  }

  findStartingAfter(moment: Date): Promise<Event[]> {
    return this.db.event.findMany({ where: { startsAt: { gt: moment } }, orderBy: { startsAt: 'asc' } });
  }

  async create(data: NewEvent): Promise<Event> {
    try {
      return await this.db.event.create({ data });
    } catch (error) {
      throw this.translateDuplicateCode(error, data.code);
    }
  }

  async update(id: string, details: EventDetails): Promise<Event | null> {
    try {
      return await this.db.event.update({ where: { id }, data: details });
    } catch (error) {
      if (isRecordNotFoundError(error)) return null;
      throw this.translateDuplicateCode(error, details.code);
    }
  }

  async delete(id: string): Promise<DeleteEventResult> {
    const bookings = await this.db.booking.count({ where: { eventId: id } });
    if (bookings > 0) return 'has_bookings';

    try {
      await this.db.event.delete({ where: { id } });
      return 'deleted';
    } catch (error) {
      if (isRecordNotFoundError(error)) return 'not_found';
      // A booking was made between the check above and the delete: the foreign key stops it.
      if (isForeignKeyError(error)) return 'has_bookings';
      throw error;
    }
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    try {
      return await this.db.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } });
    } catch (error) {
      if (isRecordNotFoundError(error)) return null;
      throw error;
    }
  }

  async reserveSeats(eventId: string, tickets: number): Promise<Event | null> {
    // One atomic UPDATE: "take the seats only if enough are left". PostgreSQL locks the row
    // while it runs, so two requests can never both take the last seat - the second one
    // re-checks the condition after the first commits and finds no row to update.
    const { count } = await this.db.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (count === 0) return null;
    return this.db.event.findUnique({ where: { id: eventId } });
  }

  async releaseSeats(eventId: string, tickets: number): Promise<void> {
    await this.db.event.update({ where: { id: eventId }, data: { seatsAvailable: { increment: tickets } } });
  }

  /**
   * The unique index on the event code is the final guard: if two requests use the same
   * new code at the same moment, the database rejects the second one.
   */
  private translateDuplicateCode(error: unknown, code: string): unknown {
    return isUniqueConstraintError(error) ? new EventCodeTakenError(code) : error;
  }
}
