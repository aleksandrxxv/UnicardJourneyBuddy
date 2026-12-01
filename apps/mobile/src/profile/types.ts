import type { Coordinates } from '@journeybuddy/shared';
import type { SwatchName } from '@/theme';

export type PlaceIcon = 'home' | 'school' | 'pool' | 'pin';

/** A place the parent approved in the portal (US-02, US-17). */
export interface Place {
  id: string;
  label: string;
  icon: PlaceIcon;
  /** "Lozells, Birmingham B19 2EP", shown under the title on "Plan trip". */
  area?: string;
  location: Coordinates;
}

/** An emergency contact from the portal; the first one is the parent's "called first" (US-18). */
export interface Helper {
  id: string;
  name: string;
  phone: string;
}

/** What the parent set up in the portal, read after pairing. */
export interface ConnectedChild {
  childId: string;
  name: string;
  places: Place[];
  helpers: Helper[];
}

/** What the child chooses on this phone only. */
export interface LocalSettings {
  avatarUri?: string;
  colour: SwatchName;
  /** Finished the picture/colour steps after pairing. */
  onboarded: boolean;
  /** Place ids of recent trips, newest first ("Go again"). */
  recentTrips: string[];
  /** Last bus summary per place, e.g. "Bus 45, then bus 33". */
  tripSummaries: Record<string, string>;
}

export type ChildProfile = ConnectedChild & LocalSettings;
