import { Booking, IBooking } from '../models/booking.model';
import { IEvent } from '../models/event.model';

export interface CreateBookingData {
  user: string;
  event: string;
  tickets: number;
  totalPrice: number;
}

export interface PopulatedBooking extends Omit<IBooking, 'event'> {
  event: IEvent | null;
}

export class BookingRepository {
  async create(data: CreateBookingData): Promise<IBooking> {
    const booking = new Booking({
      user: data.user,
      event: data.event,
      tickets: data.tickets,
      totalPrice: data.totalPrice,
      bookedAt: new Date(),
      status: 'confirmed',
    });
    return booking.save();
  }

  async findByUserId(userId: string): Promise<PopulatedBooking[]> {
    return Booking.find({ user: userId })
      .populate<{ event: IEvent | null }>('event')
      .sort({ bookedAt: -1 })
      .exec();
  }

  async findByIdWithEvent(id: string): Promise<PopulatedBooking | null> {
    return Booking.findById(id)
      .populate<{ event: IEvent | null }>('event')
      .exec();
  }

  /**
   * Atomically transitions a booking from 'confirmed' to 'cancelled'
   * only when owned by userId. Prevents double-cancellation races.
   */
  async markCancelledIfConfirmed(
    bookingId: string,
    userId: string
  ): Promise<IBooking | null> {
    return Booking.findOneAndUpdate(
      { _id: bookingId, user: userId, status: 'confirmed' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'after' }
    ).exec();
  }
}

export const bookingRepository = new BookingRepository();
