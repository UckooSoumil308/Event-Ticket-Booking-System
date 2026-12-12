import { Event, IEvent } from '../models/event.model';
import { escapeRegex } from '../utils/regex.util';
import {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

export class EventRepository {
  async create(data: CreateEventInput): Promise<IEvent> {
    const event = new Event(data);
    return event.save();
  }

  async findUpcoming(now: Date = new Date()): Promise<IEvent[]> {
    return Event.find({ dateTime: { $gt: now } })
      .sort({ dateTime: 1 })
      .exec();
  }

  async search(filters: SearchEventsQuery, now: Date = new Date()): Promise<IEvent[]> {
    const query: Record<string, unknown> = {};

    if (filters.name) {
      query.name = { $regex: escapeRegex(filters.name), $options: 'i' };
    }

    if (filters.venue) {
      query.venue = { $regex: escapeRegex(filters.venue), $options: 'i' };
    }

    if (filters.category) {
      query.category = {
        $regex: `^${escapeRegex(filters.category)}$`,
        $options: 'i',
      };
    }

    const dateFilter: Record<string, Date> = {};
    if (filters.startDate) {
      dateFilter.$gte = filters.startDate;
    } else {
      dateFilter.$gt = now;
    }
    if (filters.endDate) {
      dateFilter.$lte = filters.endDate;
    }
    query.dateTime = dateFilter;

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (filters.minPrice !== undefined) {
        priceFilter.$gte = filters.minPrice;
      }
      if (filters.maxPrice !== undefined) {
        priceFilter.$lte = filters.maxPrice;
      }
      query.ticketPrice = priceFilter;
    }

    return Event.find(query).sort({ dateTime: 1 }).exec();
  }

  async findById(id: string): Promise<IEvent | null> {
    return Event.findById(id).exec();
  }

  async findByEventCode(eventCode: string): Promise<IEvent | null> {
    return Event.findOne({ eventCode: eventCode.trim().toUpperCase() }).exec();
  }

  async updateById(id: string, data: UpdateEventInput): Promise<IEvent | null> {
    return Event.findByIdAndUpdate(id, data, {
      returnDocument: 'after',
      runValidators: true,
    }).exec();
  }

  async deleteById(id: string): Promise<IEvent | null> {
    return Event.findByIdAndDelete(id).exec();
  }

  async incrementSeats(id: string, seats: number): Promise<IEvent | null> {
    return Event.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: seats } },
      { returnDocument: 'after', runValidators: true }
    ).exec();
  }

  /**
   * Atomically decrements seatsAvailable only if the event is upcoming
   * and has enough seats remaining. Prevents overbooking under concurrency.
   */
  async decrementSeatsIfAvailable(
    eventId: string,
    tickets: number,
    now: Date = new Date()
  ): Promise<IEvent | null> {
    return Event.findOneAndUpdate(
      {
        _id: eventId,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { returnDocument: 'after' }
    ).exec();
  }
}

export const eventRepository = new EventRepository();
