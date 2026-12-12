import { Router } from 'express';
import { EventController } from '../controllers/event-controller';
import { requireAdmin } from '../middleware/require-admin';

/** Every route here already requires a logged-in user; admin-only routes add requireAdmin. */
export function createEventRouter(controller: EventController): Router {
  const router = Router();
  router.get('/', controller.listUpcoming);
  router.get('/search', controller.search);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);
  return router;
}
