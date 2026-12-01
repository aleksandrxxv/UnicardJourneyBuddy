import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth.js';
import type { ContactInput, ContactService } from '../services/ContactService.js';

type Params = { childId: string; contactId: string };

function body(req: Request): ContactInput {
  const b = (req.body ?? {}) as Partial<ContactInput>;
  return {
    name: String(b.name ?? ''),
    relationship: String(b.relationship ?? ''),
    phone: String(b.phone ?? ''),
    isPrimary: typeof b.isPrimary === 'boolean' ? b.isPrimary : undefined,
  };
}

export function createContactController(contacts: ContactService) {
  return {
    async list(req: Request<Params>, res: Response) {
      res.json(await contacts.list(currentUser(req), req.params.childId));
    },
    async add(req: Request<Params>, res: Response) {
      res.status(201).json(await contacts.add(currentUser(req), req.params.childId, body(req)));
    },
    async update(req: Request<Params>, res: Response) {
      res.json(await contacts.update(currentUser(req), req.params.childId, req.params.contactId, body(req)));
    },
    async remove(req: Request<Params>, res: Response) {
      await contacts.remove(currentUser(req), req.params.childId, req.params.contactId);
      res.status(204).end();
    },
  };
}
