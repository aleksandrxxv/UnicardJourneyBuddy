import { Router } from 'express';
import type { createChildController } from '../controllers/childController.js';
import type { createContactController } from '../controllers/contactController.js';
import type { createPlaceController } from '../controllers/placeController.js';
import { requireParent } from '../middleware/auth.js';

export function childrenRouter(
  controller: ReturnType<typeof createChildController>,
  places: ReturnType<typeof createPlaceController>,
  contacts: ReturnType<typeof createContactController>,
) {
  const router = Router();
  router.get('/', requireParent, controller.list);
  router.post('/', requireParent, controller.create);

  router.get('/:childId/destinations', controller.listDestinations);
  router.post('/:childId/destinations', requireParent, places.add);
  router.put('/:childId/destinations/:placeId', requireParent, places.update);
  router.delete('/:childId/destinations/:placeId', requireParent, places.remove);

  router.get('/:childId/contacts', contacts.list);
  router.post('/:childId/contacts', requireParent, contacts.add);
  router.put('/:childId/contacts/:contactId', requireParent, contacts.update);
  router.delete('/:childId/contacts/:contactId', requireParent, contacts.remove);

  router.post('/:childId/pairing-code', requireParent, controller.createPairingCode);
  router.delete('/:childId/devices', requireParent, controller.unpair);
  return router;
}
