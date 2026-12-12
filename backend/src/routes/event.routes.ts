import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { eventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

export const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get('/search', eventController.search);
eventRouter.get('/', eventController.listUpcoming);
eventRouter.post('/import-live', requireAdmin, eventController.importLive);
eventRouter.post('/', requireAdmin, eventController.create);
eventRouter.put('/:id', requireAdmin, eventController.update);
eventRouter.post('/:id/add-seats', requireAdmin, eventController.addSeats);
eventRouter.post('/:id/book', bookingController.book);
eventRouter.delete('/:id', requireAdmin, eventController.remove);
