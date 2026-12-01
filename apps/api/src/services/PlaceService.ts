import type { SavedDestination } from '@journeybuddy/shared';
import { HttpError } from '../errors.js';
import type { PostcodeLookup } from '../integrations/geocoding/PostcodeLookup.js';
import type { AuthUser } from '../middleware/auth.js';
import type { FirestoreChildRepository } from '../repositories/FirestoreChildRepository.js';
import type { ChildService } from './ChildService.js';

export const PLACE_ICONS = ['home', 'school', 'pool', 'pin'] as const;

export interface PlaceInput {
  label: string;
  icon: string;
  postcode: string;
}

/** Parent-approved places for a child (US-02, US-17). */
export class PlaceService {
  constructor(
    private readonly repo: FirestoreChildRepository,
    private readonly children: ChildService,
    private readonly postcodes: PostcodeLookup,
  ) {}

  async add(parent: AuthUser, childId: string, input: PlaceInput): Promise<SavedDestination> {
    await this.children.assertAccess(parent, childId);
    const place = await this.build(this.repo.newDestinationId(childId), input);
    await this.repo.saveDestination(childId, place);
    return place;
  }

  async update(parent: AuthUser, childId: string, placeId: string, input: PlaceInput): Promise<SavedDestination> {
    await this.children.assertAccess(parent, childId);
    if (!(await this.repo.destinationExists(childId, placeId))) throw new HttpError(404, 'Place not found');
    const place = await this.build(placeId, input);
    await this.repo.saveDestination(childId, place);
    return place;
  }

  async remove(parent: AuthUser, childId: string, placeId: string): Promise<void> {
    await this.children.assertAccess(parent, childId);
    await this.repo.deleteDestination(childId, placeId);
  }

  private async build(id: string, input: PlaceInput): Promise<SavedDestination> {
    const label = input.label.trim();
    if (!label || label.length > 40) throw new HttpError(400, 'Give the place a name (max 40 characters)');
    if (!(PLACE_ICONS as readonly string[]).includes(input.icon)) throw new HttpError(400, `Icon must be one of: ${PLACE_ICONS.join(', ')}`);
    let found;
    try {
      found = await this.postcodes.lookup(input.postcode);
    } catch {
      throw new HttpError(503, 'Could not check the postcode right now, please try again');
    }
    if (!found) throw new HttpError(400, 'That postcode was not found');
    return { id, label, icon: input.icon, address: `${found.area} ${found.postcode}`.trim(), location: found.location };
  }
}
