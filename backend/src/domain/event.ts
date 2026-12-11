export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface Event {
  id: string;
  /** Human-friendly unique code, e.g. "ROCK-26". Always upper case. */
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  /** Price of one ticket in paise (1 rupee = 100 paise). Integers avoid rounding errors. */
  ticketPricePaise: number;
  seatsAvailable: number;
}

/** Business rule: an event has started once its start time is reached. */
export function hasStarted(event: Pick<Event, 'startsAt'>, now: Date): boolean {
  return event.startsAt.getTime() <= now.getTime();
}
