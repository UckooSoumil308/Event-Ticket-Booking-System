import { Router } from 'express';
import { eventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

export const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get('/search', eventController.search);
eventRouter.get('/', eventController.listUpcoming);
eventRouter.post('/', requireAdmin, eventController.create);
eventRouter.put('/:id', requireAdmin, eventController.update);
eventRouter.post('/:id/add-seats', requireAdmin, eventController.addSeats);
eventRouter.delete('/:id', requireAdmin, eventController.remove);
