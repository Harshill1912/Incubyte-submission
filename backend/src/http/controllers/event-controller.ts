import { Request, Response } from 'express';
import { EventService } from '../../services/event-service';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from '../schemas/event-schemas';
import { parse } from '../validation';

/** Translates HTTP requests into EventService calls. Contains no business rules. */
export class EventController {
  constructor(private readonly events: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.events.createEvent(parse(createEventSchema, req.body));
    res.status(201).json({ event });
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    res.json({ events: await this.events.listUpcomingEvents() });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const criteria = parse(searchEventsSchema, req.query);
    res.json({ events: await this.events.searchEvents(criteria) });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const event = await this.events.updateEvent(String(req.params.id), parse(updateEventSchema, req.body));
    res.json({ event });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.events.deleteEvent(String(req.params.id));
    res.status(204).end();
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { seats } = parse(addSeatsSchema, req.body);
    res.json({ event: await this.events.addSeats(String(req.params.id), seats) });
  };
}
