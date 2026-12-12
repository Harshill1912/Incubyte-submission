import { z } from 'zod';
import { EVENT_CATEGORIES } from '../../domain/event';

/** An ISO 8601 date-time such as 2027-01-15T18:30:00.000Z, converted to a Date. */
const isoDateTime = z
  .string()
  .datetime({ offset: true, message: 'Must be an ISO 8601 date-time, e.g. 2027-01-15T18:30:00.000Z.' })
  .transform((value) => new Date(value));

const paise = z.number().int('Must be a whole number of paise.').min(0);

const eventDetails = {
  code: z.string().trim().min(1, 'Event code is required.').max(30),
  name: z.string().trim().min(1, 'Name is required.').max(200),
  venue: z.string().trim().min(1, 'Venue is required.').max(200),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: isoDateTime,
  ticketPricePaise: paise,
};

export const createEventSchema = z.object({
  ...eventDetails,
  seatsAvailable: z.number().int().min(0),
});

export const updateEventSchema = z.object(eventDetails);

/** Only checks the shape; the "whole number of at least 1" rule lives in EventService. */
export const addSeatsSchema = z.object({ seats: z.number() });

/** Query strings arrive as text, so numbers are converted before they are checked. */
const paiseFromQuery = z.coerce.number().int().min(0);

export const searchEventsSchema = z
  .object({
    name: z.string().optional(),
    venue: z.string().optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    dateFrom: isoDateTime.optional(),
    dateTo: isoDateTime.optional(),
    minPricePaise: paiseFromQuery.optional(),
    maxPricePaise: paiseFromQuery.optional(),
  })
  .refine(({ dateFrom, dateTo }) => !dateFrom || !dateTo || dateFrom <= dateTo, {
    path: ['dateTo'],
    message: 'dateTo must not be before dateFrom.',
  })
  .refine(
    ({ minPricePaise, maxPricePaise }) =>
      minPricePaise === undefined || maxPricePaise === undefined || minPricePaise <= maxPricePaise,
    { path: ['maxPricePaise'], message: 'maxPricePaise must not be less than minPricePaise.' },
  );
