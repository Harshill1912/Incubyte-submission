import { EventService } from '../../../src/services/event-service';
import { FixedClock } from '../../fakes/fixed-clock';
import { InMemoryEventRepository } from '../../fakes/in-memory-event-repository';
import { anEvent, NOW } from '../../support/builders';

describe('EventService.deleteEvent', () => {
  let events: InMemoryEventRepository;
  let service: EventService;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    service = new EventService(events, new FixedClock(NOW));
  });

  it('removes the event', async () => {
    const event = await service.createEvent(anEvent());

    await service.deleteEvent(event.id);

    expect(await events.findById(event.id)).toBeNull();
  });

  it('fails with EVENT_NOT_FOUND for an unknown id', async () => {
    await expect(service.deleteEvent('no-such-id')).rejects.toMatchObject({ code: 'EVENT_NOT_FOUND' });
  });
});
