import { AppError } from '../middlewares/error.middleware';
import { BookingStatus, IBooking } from '../models/booking.model';
import {
  bookingRepository,
  BookingRepository,
  PopulatedBooking,
} from '../repositories/booking.repository';
import { eventRepository, EventRepository } from '../repositories/event.repository';
import { validateObjectId } from '../utils/objectId.util';
import { EventDTO, toEventDTO } from './event.service';

export interface BookingDTO {
  id: string;
  user: string;
  event: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookingWithEventDTO {
  id: string;
  user: string;
  event: EventDTO | null;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export const toBookingDTO = (booking: IBooking): BookingDTO => ({
  id: booking._id.toString(),
  user: booking.user.toString(),
  event: booking.event.toString(),
  tickets: booking.tickets,
  totalPrice: booking.totalPrice,
  bookedAt: booking.bookedAt.toISOString(),
  status: booking.status,
});

export const toBookingWithEventDTO = (
  booking: PopulatedBooking
): BookingWithEventDTO => ({
  id: booking._id.toString(),
  user: booking.user.toString(),
  event: booking.event ? toEventDTO(booking.event) : null,
  tickets: booking.tickets,
  totalPrice: booking.totalPrice,
  bookedAt: booking.bookedAt.toISOString(),
  status: booking.status,
});

/**
 * Business logic layer for ticket bookings and cancellations.
 * Uses atomic conditional updates to remain race-condition safe under concurrency.
 */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository = bookingRepository,
    private readonly events: EventRepository = eventRepository
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<BookingDTO> {
    validateObjectId(eventId, 'event');

    const now = new Date();
    const updatedEvent = await this.events.decrementSeatsIfAvailable(
      eventId,
      tickets,
      now
    );

    if (!updatedEvent) {
      const event = await this.events.findById(eventId);
      if (!event) {
        throw new AppError('Event not found', 404);
      }
      if (event.dateTime <= now) {
        throw new AppError('Cannot book tickets for a past event', 400);
      }
      throw new AppError('Not enough seats available', 400);
    }

    const totalPrice = updatedEvent.ticketPrice * tickets;

    try {
      const booking = await this.bookings.create({
        user: userId,
        event: eventId,
        tickets,
        totalPrice,
      });
      return toBookingDTO(booking);
    } catch (err) {
      // Compensate by restoring the atomically decremented seats if booking persistence fails.
      await this.events.incrementSeats(eventId, tickets);
      throw err;
    }
  }

  async getUserBookings(userId: string): Promise<BookingWithEventDTO[]> {
    const bookings = await this.bookings.findByUserId(userId);
    return bookings.map(toBookingWithEventDTO);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingDTO> {
    validateObjectId(bookingId, 'booking');

    const booking = await this.bookings.findByIdWithEvent(bookingId);
    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    if (booking.user.toString() !== userId) {
      throw new AppError('Only the user who made this booking can cancel it', 403);
    }

    if (booking.status === 'cancelled') {
      throw new AppError('Booking is already cancelled', 400);
    }

    if (!booking.event) {
      throw new AppError('Associated event not found', 404);
    }

    if (booking.event.dateTime <= new Date()) {
      throw new AppError('Cannot cancel a booking after the event has started', 400);
    }

    const cancelled = await this.bookings.markCancelledIfConfirmed(bookingId, userId);
    if (!cancelled) {
      throw new AppError('Booking is already cancelled', 400);
    }

    await this.events.incrementSeats(booking.event._id.toString(), booking.tickets);

    return toBookingDTO(cancelled);
  }
}

export const bookingService = new BookingService();
