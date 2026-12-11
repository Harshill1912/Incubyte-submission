import { EventService } from '../../../src/services/event-service';
import { FixedClock } from '../../fakes/fixed-clock';
import { InMemoryEventRepository } from '../../fakes/in-memory-event-repository';
import { anEvent, NOW } from '../../support/builders';

describe('EventService.addSeats', () => {
  let events: InMemoryEventRepository;
  let service: EventService;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    service = new EventService(events, new FixedClock(NOW));
  });

  it('increases the seats available by the given amount', async () => {
    const event = await service.createEvent(anEvent({ seatsAvailable: 10 }));

    const updated = await service.addSeats(event.id, 50);

    expect(updated.seatsAvailable).toBe(60);
    expect((await events.findById(event.id))?.seatsAvailable).toBe(60);
  });

  it.each([0, -5, 2.5, Number.NaN])('rejects %p because seats must be a whole number of at least 1', async (seats) => {
    const event = await service.createEvent(anEvent({ seatsAvailable: 10 }));

    await expect(service.addSeats(event.id, seats)).rejects.toMatchObject({ code: 'INVALID_SEAT_COUNT' });
    expect((await events.findById(event.id))?.seatsAvailable).toBe(10);
  });

  it('fails with EVENT_NOT_FOUND for an unknown id', async () => {
    await expect(service.addSeats('no-such-id', 5)).rejects.toMatchObject({ code: 'EVENT_NOT_FOUND' });
  });
});
