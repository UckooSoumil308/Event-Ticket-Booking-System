export interface CalendarEventInput {
  bookingId: string;
  eventCode: string;
  name: string;
  venue: string;
  dateTime: string;
  tickets: number;
}

const formatUtcIcsDate = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(
    date.getUTCDate()
  )}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
    date.getUTCSeconds()
  )}Z`;
};

const escapeIcsText = (value: string): string =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');

/**
 * Generates an RFC 5545 compliant .ics calendar string for a booked event.
 */
export const buildEventIcsContent = (input: CalendarEventInput): string => {
  const start = new Date(input.dateTime);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const now = new Date();

  const description = [
    `Event Code: ${input.eventCode}`,
    `Booking ID: ${input.bookingId}`,
    `Tickets: ${input.tickets}`,
    'Presented via QUICKETS',
  ].join('\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//QUICKETS//Event Ticket Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${input.bookingId}@quickets.app`,
    `DTSTAMP:${formatUtcIcsDate(now)}`,
    `DTSTART:${formatUtcIcsDate(start)}`,
    `DTEND:${formatUtcIcsDate(end)}`,
    `SUMMARY:${escapeIcsText(input.name)}`,
    `LOCATION:${escapeIcsText(input.venue)}`,
    `DESCRIPTION:${description}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

/**
 * Triggers a browser download of an .ics calendar file for the booked event.
 */
export const downloadEventCalendar = (input: CalendarEventInput): void => {
  const content = buildEventIcsContent(input);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `event-${input.eventCode.toLowerCase()}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
