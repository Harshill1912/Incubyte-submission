import { z } from 'zod';

/** Only checks the shape; the "whole number of at least 1" rule lives in BookingService. */
export const bookTicketsSchema = z.object({ tickets: z.number() });
