import { Event } from '../../src/models/event.model';
import { EventDTO, toEventDTO } from '../../src/services/event.service';

export interface TestEventOverrides {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date | string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

let eventCounter = 1;

/**
 * Inserts a valid upcoming test event into the Atlas test database
 * with a unique auto-generated eventCode unless overridden.
 */
export const createTestEvent = async (
  overrides: TestEventOverrides = {}
): Promise<EventDTO> => {
  const uniqueSuffix = `${Date.now()}-${eventCounter++}`;
  const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const event = await Event.create({
    eventCode: (overrides.eventCode ?? `EVT-TEST-${uniqueSuffix}`).trim().toUpperCase(),
    name: overrides.name ?? 'Sample Concert Night',
    venue: overrides.venue ?? 'Main Arena',
    category: overrides.category ?? 'Concert',
    dateTime: overrides.dateTime ? new Date(overrides.dateTime) : defaultDate,
    ticketPrice: overrides.ticketPrice ?? 50,
    seatsAvailable: overrides.seatsAvailable ?? 100,
  });

  return toEventDTO(event);
};
