import type { EmergencyContact } from '@journeybuddy/shared';
import { HttpError } from '../errors.js';
import type { AuthUser } from '../middleware/auth.js';
import type { FirestoreChildRepository } from '../repositories/FirestoreChildRepository.js';
import type { ChildService } from './ChildService.js';

export interface ContactInput {
  name: string;
  relationship: string;
  phone: string;
  isPrimary?: boolean;
}

/** Emergency contacts for a child (US-18). There is always exactly one primary contact when any exist. */
export class ContactService {
  constructor(
    private readonly repo: FirestoreChildRepository,
    private readonly children: ChildService,
  ) {}

  /** Parents manage contacts; the child's paired phone reads them for the help screen. */
  async list(user: AuthUser, childId: string): Promise<EmergencyContact[]> {
    await this.children.assertAccess(user, childId);
    return sortContacts(await this.repo.listContacts(childId));
  }

  async add(parent: AuthUser, childId: string, input: ContactInput): Promise<EmergencyContact> {
    await this.children.assertAccess(parent, childId);
    const existing = await this.repo.listContacts(childId);
    const contact = { id: this.repo.newContactId(childId), ...validate(input), isPrimary: input.isPrimary === true || existing.length === 0 };
    await this.repo.replaceContacts(childId, withPrimary([...existing, contact], contact.isPrimary ? contact.id : undefined));
    return contact;
  }

  async update(parent: AuthUser, childId: string, contactId: string, input: ContactInput): Promise<EmergencyContact> {
    await this.children.assertAccess(parent, childId);
    const existing = await this.repo.listContacts(childId);
    const current = existing.find((c) => c.id === contactId);
    if (!current) throw new HttpError(404, 'Contact not found');
    const updated = { ...current, ...validate(input), isPrimary: input.isPrimary ?? current.isPrimary };
    const all = existing.map((c) => (c.id === contactId ? updated : c));
    const fixed = withPrimary(all, updated.isPrimary ? contactId : undefined);
    await this.repo.replaceContacts(childId, fixed);
    return fixed.find((c) => c.id === contactId)!;
  }

  async remove(parent: AuthUser, childId: string, contactId: string): Promise<void> {
    await this.children.assertAccess(parent, childId);
    const remaining = (await this.repo.listContacts(childId)).filter((c) => c.id !== contactId);
    await this.repo.replaceContacts(childId, withPrimary(remaining), [contactId]);
  }
}

function validate(input: ContactInput): Omit<EmergencyContact, 'id' | 'isPrimary'> {
  const name = input.name?.trim() ?? '';
  const relationship = input.relationship?.trim() ?? '';
  const phone = input.phone?.trim() ?? '';
  if (!name || name.length > 40) throw new HttpError(400, 'Give the contact a name (max 40 characters)');
  if (!relationship || relationship.length > 30) throw new HttpError(400, 'Say who they are, e.g. Mum or Grandpa (max 30 characters)');
  if (phone.replace(/[^\d]/g, '').length < 10) throw new HttpError(400, 'Type the whole phone number');
  return { name, relationship, phone };
}

/** Makes `primaryId` the only primary; with none given, keeps the current one or promotes the first. */
function withPrimary(contacts: EmergencyContact[], primaryId?: string): EmergencyContact[] {
  const keep = primaryId ?? contacts.find((c) => c.isPrimary)?.id ?? contacts[0]?.id;
  return contacts.map((c) => ({ ...c, isPrimary: c.id === keep }));
}

function sortContacts(contacts: EmergencyContact[]): EmergencyContact[] {
  return [...contacts].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.name.localeCompare(b.name));
}
