import { Event, IEvent } from '../models/event.model';
import { CreateEventInput, UpdateEventInput } from '../validators/event.validator';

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
}

export const eventRepository = new EventRepository();
