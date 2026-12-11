import { EventService } from '../../../src/services/event-service';
import { FixedClock } from '../../fakes/fixed-clock';
import { InMemoryEventRepository } from '../../fakes/in-memory-event-repository';
import { anEvent, daysFromNow, NOW } from '../../support/builders';

describe('EventService.listUpcomingEvents', () => {
  let service: EventService;
  let clock: FixedClock;

  beforeEach(() => {
    clock = new FixedClock(NOW);
    service = new EventService(new InMemoryEventRepository(), clock);
  });

  it('returns only events that have not started yet', async () => {
    await service.createEvent(anEvent({ code: 'PAST', startsAt: daysFromNow(-1) }));
    await service.createEvent(anEvent({ code: 'NOW', startsAt: NOW }));
    await service.createEvent(anEvent({ code: 'FUTURE', startsAt: daysFromNow(1) }));

    const upcoming = await service.listUpcomingEvents();

    expect(upcoming.map((event) => event.code)).toEqual(['FUTURE']);
  });

  it('lists the soonest event first', async () => {
    await service.createEvent(anEvent({ code: 'LATER', startsAt: daysFromNow(20) }));
    await service.createEvent(anEvent({ code: 'SOON', startsAt: daysFromNow(2) }));

    const upcoming = await service.listUpcomingEvents();

    expect(upcoming.map((event) => event.code)).toEqual(['SOON', 'LATER']);
  });

  it('uses the current time, so an event drops off the list once it starts', async () => {
    await service.createEvent(anEvent({ code: 'SOON', startsAt: daysFromNow(2) }));

    clock.set(daysFromNow(3));

    expect(await service.listUpcomingEvents()).toEqual([]);
  });
});
