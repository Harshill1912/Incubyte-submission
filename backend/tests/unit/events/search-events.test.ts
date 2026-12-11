import { EventService } from '../../../src/services/event-service';
import { FixedClock } from '../../fakes/fixed-clock';
import { InMemoryEventRepository } from '../../fakes/in-memory-event-repository';
import { anEvent, daysFromNow, NOW } from '../../support/builders';

describe('EventService.searchEvents', () => {
  let service: EventService;

  beforeEach(async () => {
    service = new EventService(new InMemoryEventRepository(), new FixedClock(NOW));
    await service.createEvent(
      anEvent({ code: 'JAZZ', name: 'Jazz Evening', venue: 'Town Hall', category: 'concert', startsAt: daysFromNow(5), ticketPricePaise: 40_000 }),
    );
    await service.createEvent(
      anEvent({ code: 'DEVCON', name: 'Developer Conference', venue: 'Expo Centre', category: 'conference', startsAt: daysFromNow(10), ticketPricePaise: 250_000 }),
    );
    await service.createEvent(
      anEvent({ code: 'FINAL', name: 'Cricket Final', venue: 'City Stadium', category: 'sports', startsAt: daysFromNow(20), ticketPricePaise: 120_000 }),
    );
    await service.createEvent(
      anEvent({ code: 'PLAY', name: 'Evening Play', venue: 'Town Hall', category: 'theatre', startsAt: daysFromNow(2), ticketPricePaise: 30_000 }),
    );
  });

  const codes = async (criteria: Parameters<EventService['searchEvents']>[0]) =>
    (await service.searchEvents(criteria)).map((event) => event.code);

  it('returns every event, soonest first, when no criteria are given', async () => {
    expect(await codes({})).toEqual(['PLAY', 'JAZZ', 'DEVCON', 'FINAL']);
  });

  it('searches by name', async () => {
    expect(await codes({ name: 'evening' })).toEqual(['PLAY', 'JAZZ']);
  });

  it('searches by venue', async () => {
    expect(await codes({ venue: 'stadium' })).toEqual(['FINAL']);
  });

  it('searches by category', async () => {
    expect(await codes({ category: 'conference' })).toEqual(['DEVCON']);
  });

  it('searches by date range', async () => {
    expect(await codes({ dateFrom: daysFromNow(4), dateTo: daysFromNow(12) })).toEqual(['JAZZ', 'DEVCON']);
  });

  it('searches by price range', async () => {
    expect(await codes({ minPricePaise: 35_000, maxPricePaise: 150_000 })).toEqual(['JAZZ', 'FINAL']);
  });

  it('requires an event to match every criterion that was given', async () => {
    expect(await codes({ venue: 'town hall', category: 'theatre' })).toEqual(['PLAY']);
    expect(await codes({ name: 'jazz', category: 'sports' })).toEqual([]);
  });
});
