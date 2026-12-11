import { EventCodeTakenError, EventNotFoundError } from '../domain/errors';
import { Event } from '../domain/event';
import { EventDetails, EventReader, EventWriter, NewEvent } from '../repositories/event-repository';
import { Clock } from './ports/clock';

export class EventService {
  constructor(
    private readonly events: EventReader & EventWriter,
    private readonly clock: Clock,
  ) {}

  async createEvent(input: NewEvent): Promise<Event> {
    const code = input.code.trim().toUpperCase();
    if (await this.events.findByCode(code)) {
      throw new EventCodeTakenError(code);
    }
    return this.events.create({ ...input, code });
  }

  async updateEvent(id: string, details: EventDetails): Promise<Event> {
    const code = details.code.trim().toUpperCase();
    const eventWithCode = await this.events.findByCode(code);
    if (eventWithCode && eventWithCode.id !== id) {
      throw new EventCodeTakenError(code);
    }

    const updated = await this.events.update(id, { ...details, code });
    if (!updated) {
      throw new EventNotFoundError();
    }
    return updated;
  }
}
