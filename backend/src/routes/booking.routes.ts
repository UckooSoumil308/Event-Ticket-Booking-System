import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', bookingController.myBookings);
bookingRouter.post('/:id/cancel', bookingController.cancel);
