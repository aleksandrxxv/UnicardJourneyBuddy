import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import type { PlaceInput, PlaceService } from '../services/PlaceService.js';

type Params = { childId: string; placeId: string };

function body(req: Request): PlaceInput {
  const b = (req.body ?? {}) as Partial<PlaceInput>;
  return { label: String(b.label ?? ''), icon: String(b.icon ?? ''), postcode: String(b.postcode ?? '') };
}

export function createPlaceController(places: PlaceService) {
  return {
    async add(req: Request<Params>, res: Response) {
      res.status(201).json(await places.add(currentUser(req), req.params.childId, body(req)));
    },
    async update(req: Request<Params>, res: Response) {
      res.json(await places.update(currentUser(req), req.params.childId, req.params.placeId, body(req)));
    },
    async remove(req: Request<Params>, res: Response) {
      await places.remove(currentUser(req), req.params.childId, req.params.placeId);
      res.status(204).end();
    },
  };
}
