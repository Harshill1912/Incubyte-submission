import { EventCodeTakenError } from '../domain/errors';
import { Event } from '../domain/event';
import { EventReader, EventWriter, NewEvent } from '../repositories/event-repository';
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
}
