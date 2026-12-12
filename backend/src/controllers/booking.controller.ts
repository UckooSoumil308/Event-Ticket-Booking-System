import { NextFunction, Request, Response } from 'express';
import { AppError } from '../middlewares/error.middleware';
import { bookingService, BookingService } from '../services/booking.service';
import { createBookingSchema } from '../validators/booking.validator';

/**
 * HTTP controller for booking and cancellation endpoints.
 */
export class BookingController {
  constructor(private readonly service: BookingService = bookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const eventId = String(req.params.id);
      const { tickets } = createBookingSchema.parse(req.body);
      const booking = await this.service.bookTickets(req.user.id, eventId, tickets);
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  myBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const bookings = await this.service.getUserBookings(req.user.id);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const bookingId = String(req.params.id);
      const booking = await this.service.cancelBooking(req.user.id, bookingId);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}

export const bookingController = new BookingController();
