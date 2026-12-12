import { AppError } from '../middlewares/error.middleware';
import { IEvent } from '../models/event.model';
import { eventRepository, EventRepository } from '../repositories/event.repository';
import { validateObjectId } from '../utils/objectId.util';
import {
  CreateEventInput,
  ImportLiveEventsInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';
import {
  serpApiEventsProvider,
  SerpApiEventsProvider,
} from './serpapi-events.provider';

export interface EventDTO {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImportLiveEventsResult {
  importedCount: number;
  skippedCount: number;
  events: EventDTO[];
}

/**
 * Maps an Event Mongoose document to a clean public API DTO.
 */
export const toEventDTO = (event: IEvent): EventDTO => ({
  id: event._id.toString(),
  eventCode: event.eventCode,
  name: event.name,
  venue: event.venue,
  category: event.category,
  dateTime: event.dateTime.toISOString(),
  ticketPrice: event.ticketPrice,
  seatsAvailable: event.seatsAvailable,
  ...(event.imageUrl ? { imageUrl: event.imageUrl } : {}),
  createdAt: event.createdAt.toISOString(),
  updatedAt: event.updatedAt.toISOString(),
});

/**
 * Business logic layer for event management.
 */
export class EventService {
  constructor(
    private readonly events: EventRepository = eventRepository,
    private readonly liveProvider: SerpApiEventsProvider = serpApiEventsProvider
  ) {}

  async createEvent(input: CreateEventInput): Promise<EventDTO> {
    const normalizedCode = input.eventCode.trim().toUpperCase();
    const existing = await this.events.findByEventCode(normalizedCode);
    if (existing) {
      throw new AppError(`Event code "${normalizedCode}" is already in use`, 409);
    }

    const created = await this.events.create({
      ...input,
      eventCode: normalizedCode,
    });

    return toEventDTO(created);
  }

  async getUpcomingEvents(): Promise<EventDTO[]> {
    const events = await this.events.findUpcoming(new Date());
    return events.map(toEventDTO);
  }

  async searchEvents(filters: SearchEventsQuery): Promise<EventDTO[]> {
    const events = await this.events.search(filters, new Date());
    return events.map(toEventDTO);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDTO> {
    validateObjectId(id, 'event');

    const existingEvent = await this.events.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    const updatePayload: UpdateEventInput = { ...input };

    // Prevent colliding with another event's code while allowing the event to keep its own code.
    if (updatePayload.eventCode) {
      const normalizedCode = updatePayload.eventCode.trim().toUpperCase();
      const collision = await this.events.findByEventCode(normalizedCode);
      if (collision && collision._id.toString() !== id) {
        throw new AppError(`Event code "${normalizedCode}" is already in use`, 409);
      }
      updatePayload.eventCode = normalizedCode;
    }

    const updated = await this.events.updateById(id, updatePayload);
    if (!updated) {
      throw new AppError('Event not found', 404);
    }

    return toEventDTO(updated);
  }

  async deleteEvent(id: string): Promise<void> {
    validateObjectId(id, 'event');

    const deleted = await this.events.deleteById(id);
    if (!deleted) {
      throw new AppError('Event not found', 404);
    }
  }

  async addSeats(id: string, seats: number): Promise<EventDTO> {
    validateObjectId(id, 'event');

    const updated = await this.events.incrementSeats(id, seats);
    if (!updated) {
      throw new AppError('Event not found', 404);
    }

    return toEventDTO(updated);
  }

  async importLiveEvents(
    params: ImportLiveEventsInput
  ): Promise<ImportLiveEventsResult> {
    const candidates = await this.liveProvider.fetchEvents(params);
    const imported: EventDTO[] = [];
    let skippedCount = 0;

    for (const candidate of candidates) {
      const existing = await this.events.findByEventCode(candidate.eventCode);
      if (existing) {
        skippedCount += 1;
        continue;
      }

      const created = await this.events.create(candidate);
      imported.push(toEventDTO(created));
    }

    return {
      importedCount: imported.length,
      skippedCount,
      events: imported,
    };
  }
}

export const eventService = new EventService();
