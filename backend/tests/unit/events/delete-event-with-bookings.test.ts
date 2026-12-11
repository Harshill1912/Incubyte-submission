import { EventService } from '../../../src/services/event-service';
import { FixedClock } from '../../fakes/fixed-clock';
import { InMemoryEventRepository } from '../../fakes/in-memory-event-repository';
import { anEvent, NOW } from '../../support/builders';

describe('EventService.deleteEvent - events with bookings', () => {
  it('refuses to delete an event that has bookings, so booking history is never lost', async () => {
    const events = new InMemoryEventRepository();
    const service = new EventService(events, new FixedClock(NOW));
    const event = await service.createEvent(anEvent());
    events.eventIdsWithBookings.add(event.id);

    await expect(service.deleteEvent(event.id)).rejects.toMatchObject({ code: 'EVENT_HAS_BOOKINGS' });
    expect(await events.findById(event.id)).not.toBeNull();
  });
});
