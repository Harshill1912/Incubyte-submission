import { randomUUID } from 'crypto';
import { Event } from '../../src/domain/event';
import { EventDetails, EventReader, EventWriter, NewEvent, SeatInventory } from '../../src/repositories/event-repository';

/** Test double: keeps events in an array instead of a database. */
export class InMemoryEventRepository implements EventReader, EventWriter, SeatInventory {
  events: Event[] = [];

  async findById(id: string): Promise<Event | null> {
    return this.copyOf(this.events.find((event) => event.id === id));
  }

  async findByCode(code: string): Promise<Event | null> {
    return this.copyOf(this.events.find((event) => event.code === code));
  }

  async findAll(): Promise<Event[]> {
    return this.sortedByStart(this.events);
  }

  async findStartingAfter(moment: Date): Promise<Event[]> {
    return this.sortedByStart(this.events.filter((event) => event.startsAt > moment));
  }

  async create(data: NewEvent): Promise<Event> {
    const event: Event = { id: randomUUID(), ...data };
    this.events.push(event);
    return { ...event };
  }

  async update(id: string, details: EventDetails): Promise<Event | null> {
    const event = this.events.find((candidate) => candidate.id === id);
    if (!event) return null;
    Object.assign(event, details);
    return { ...event };
  }

  async delete(id: string): Promise<boolean> {
    const before = this.events.length;
    this.events = this.events.filter((event) => event.id !== id);
    return this.events.length < before;
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    const event = this.events.find((candidate) => candidate.id === id);
    if (!event) return null;
    event.seatsAvailable += seats;
    return { ...event };
  }

  async reserveSeats(id: string, tickets: number): Promise<Event | null> {
    const event = this.events.find((candidate) => candidate.id === id);
    if (!event || event.seatsAvailable < tickets) return null;
    event.seatsAvailable -= tickets;
    return { ...event };
  }

  async releaseSeats(id: string, tickets: number): Promise<void> {
    const event = this.events.find((candidate) => candidate.id === id);
    if (event) event.seatsAvailable += tickets;
  }

  private copyOf(event: Event | undefined): Event | null {
    return event ? { ...event } : null;
  }

  private sortedByStart(events: Event[]): Event[] {
    return events.map((event) => ({ ...event })).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }
}
