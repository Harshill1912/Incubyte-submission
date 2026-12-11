import {
  EventCodeTakenError,
  EventHasBookingsError,
  EventNotFoundError,
  InvalidSeatCountError,
} from '../domain/errors';
import { Event } from '../domain/event';
import { buildEventFilters, EventSearchCriteria } from '../domain/event-filters';
import { EventDetails, EventReader, EventWriter, NewEvent } from '../repositories/event-repository';
import { Clock } from './ports/clock';

export class EventService {
  constructor(
    private readonly events: EventReader & EventWriter,
    private readonly clock: Clock,
  ) {}

  async createEvent(input: NewEvent): Promise<Event> {
    const code = normaliseCode(input.code);
    await this.ensureCodeIsFree(code);
    return this.events.create({ ...input, code });
  }

  async updateEvent(id: string, details: EventDetails): Promise<Event> {
    const code = normaliseCode(details.code);
    await this.ensureCodeIsFree(code, id);

    const updated = await this.events.update(id, { ...details, code });
    if (!updated) {
      throw new EventNotFoundError();
    }
    return updated;
  }

  async deleteEvent(id: string): Promise<void> {
    const result = await this.events.delete(id);
    if (result === 'not_found') {
      throw new EventNotFoundError();
    }
    if (result === 'has_bookings') {
      throw new EventHasBookingsError();
    }
  }

  /** Events that have not started yet, soonest first. */
  async listUpcomingEvents(): Promise<Event[]> {
    return this.events.findStartingAfter(this.clock.now());
  }

  /** Events matching every given criterion, soonest first. Empty criteria match everything. */
  async searchEvents(criteria: EventSearchCriteria): Promise<Event[]> {
    const filters = buildEventFilters(criteria);
    const allEvents = await this.events.findAll();
    return allEvents.filter((event) => filters.every((filter) => filter.matches(event)));
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new InvalidSeatCountError();
    }

    const updated = await this.events.addSeats(id, seats);
    if (!updated) {
      throw new EventNotFoundError();
    }
    return updated;
  }

  /** Business rule: no two events may share a code. An event may keep its own code. */
  private async ensureCodeIsFree(code: string, ownEventId?: string): Promise<void> {
    const eventWithCode = await this.events.findByCode(code);
    if (eventWithCode && eventWithCode.id !== ownEventId) {
      throw new EventCodeTakenError(code);
    }
  }
}

/** Event codes are compared in upper case without surrounding spaces. */
function normaliseCode(code: string): string {
  return code.trim().toUpperCase();
}
