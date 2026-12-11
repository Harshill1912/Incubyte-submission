import { Event } from '../../../src/domain/event';
import { EventService } from '../../../src/services/event-service';
import { FixedClock } from '../../fakes/fixed-clock';
import { InMemoryEventRepository } from '../../fakes/in-memory-event-repository';
import { anEvent, daysFromNow, NOW } from '../../support/builders';

describe('EventService.updateEvent', () => {
  let events: InMemoryEventRepository;
  let service: EventService;
  let rockFest: Event;

  const newDetails = {
    code: 'ROCK-27',
    name: 'Rock Fest 2027',
    venue: 'Riverfront Arena',
    category: 'concert' as const,
    startsAt: daysFromNow(30),
    ticketPricePaise: 75_000,
  };

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    service = new EventService(events, new FixedClock(NOW));
    rockFest = await service.createEvent(anEvent({ code: 'ROCK-26', seatsAvailable: 40 }));
  });

  it('changes the details of the event', async () => {
    const updated = await service.updateEvent(rockFest.id, newDetails);

    expect(updated).toMatchObject({ id: rockFest.id, ...newDetails });
    expect(await events.findById(rockFest.id)).toMatchObject(newDetails);
  });

  it('does not touch the seats available', async () => {
    const updated = await service.updateEvent(rockFest.id, newDetails);

    expect(updated.seatsAvailable).toBe(40);
  });

  it('lets an event keep its own code', async () => {
    const updated = await service.updateEvent(rockFest.id, { ...newDetails, code: 'rock-26' });

    expect(updated.code).toBe('ROCK-26');
  });

  it('rejects a code that belongs to another event and changes nothing', async () => {
    await service.createEvent(anEvent({ code: 'JAZZ-01' }));

    await expect(service.updateEvent(rockFest.id, { ...newDetails, code: 'JAZZ-01' })).rejects.toMatchObject({
      code: 'EVENT_CODE_TAKEN',
    });
    expect(await events.findById(rockFest.id)).toEqual(rockFest);
  });

  it('fails with EVENT_NOT_FOUND for an unknown id', async () => {
    await expect(service.updateEvent('no-such-id', newDetails)).rejects.toMatchObject({
      code: 'EVENT_NOT_FOUND',
    });
  });
});
