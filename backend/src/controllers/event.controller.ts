import { NextFunction, Request, Response } from 'express';
import { eventService, EventService } from '../services/event.service';
import {
  addSeatsSchema,
  createEventSchema,
  importLiveEventsSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

/**
 * HTTP controller for event management endpoints.
 * Delegates validation to Zod schemas and business logic to EventService.
 */
export class EventController {
  constructor(private readonly service: EventService = eventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = createEventSchema.parse(req.body);
      const event = await this.service.createEvent(input);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  listUpcoming = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events = await this.service.getUpcomingEvents();
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = searchEventsQuerySchema.parse(req.query);
      const events = await this.service.searchEvents(filters);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const input = updateEventSchema.parse(req.body);
      const event = await this.service.updateEvent(id, input);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      await this.service.deleteEvent(id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const { seats } = addSeatsSchema.parse(req.body);
      const event = await this.service.addSeats(id, seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  importLive = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const params = importLiveEventsSchema.parse(req.body ?? {});
      const result = await this.service.importLiveEvents(params);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };
}

export const eventController = new EventController();
