import { EventService } from '../../../src/services/event-service';
import { FixedClock } from '../../fakes/fixed-clock';
import { InMemoryEventRepository } from '../../fakes/in-memory-event-repository';
import { anEvent, NOW } from '../../support/builders';

describe('EventService.createEvent', () => {
  let events: InMemoryEventRepository;
  let service: EventService;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    service = new EventService(events, new FixedClock(NOW));
  });

  it('stores the event and returns it with a generated id', async () => {
    const created = await service.createEvent(anEvent({ code: 'ROCK-26', name: 'Rock Fest' }));

    expect(created.id).toEqual(expect.any(String));
    expect(created).toMatchObject({
      code: 'ROCK-26',
      name: 'Rock Fest',
      category: 'concert',
      ticketPricePaise: 50_000,
      seatsAvailable: 100,
    });
    expect(events.events).toHaveLength(1);
  });

  it('stores event codes in upper case without surrounding spaces', async () => {
    const created = await service.createEvent(anEvent({ code: '  rock-26 ' }));

    expect(created.code).toBe('ROCK-26');
  });

  it('rejects an event code that already exists', async () => {
    await service.createEvent(anEvent({ code: 'ROCK-26' }));

    await expect(service.createEvent(anEvent({ code: 'ROCK-26', name: 'Another' }))).rejects.toMatchObject({
      code: 'EVENT_CODE_TAKEN',
    });
    expect(events.events).toHaveLength(1);
  });

  it('treats codes that differ only in case as the same code', async () => {
    await service.createEvent(anEvent({ code: 'ROCK-26' }));

    await expect(service.createEvent(anEvent({ code: 'rock-26' }))).rejects.toMatchObject({
      code: 'EVENT_CODE_TAKEN',
    });
  });
});
