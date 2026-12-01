import type { ChildProfile, EmergencyContact, PairingCode, SavedDestination } from '@journeybuddy/shared';
import { auth } from './firebase';

const baseUrl = import.meta.env.VITE_API_URL ?? `http://${location.hostname}:4000`;

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(res.status, body?.error ?? `Request failed (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export interface PlaceInput {
  label: string;
  icon: PlaceIcon;
  postcode: string;
}

export type PlaceIcon = 'home' | 'school' | 'pool' | 'pin';

export interface ContactInput {
  name: string;
  relationship: string;
  phone: string;
  isPrimary?: boolean;
}

const json = (body: unknown) => ({ body: JSON.stringify(body) });

export const api = {
  listChildren: () => request<ChildProfile[]>('/children'),
  createChild: (name: string) => request<ChildProfile>('/children', { method: 'POST', body: JSON.stringify({ name }) }),
  destinations: (childId: string) => request<SavedDestination[]>(`/children/${childId}/destinations`),
  addPlace: (childId: string, place: PlaceInput) =>
    request<SavedDestination>(`/children/${childId}/destinations`, { method: 'POST', ...json(place) }),
  updatePlace: (childId: string, placeId: string, place: PlaceInput) =>
    request<SavedDestination>(`/children/${childId}/destinations/${placeId}`, { method: 'PUT', ...json(place) }),
  removePlace: (childId: string, placeId: string) =>
    request<void>(`/children/${childId}/destinations/${placeId}`, { method: 'DELETE' }),
  contacts: (childId: string) => request<EmergencyContact[]>(`/children/${childId}/contacts`),
  addContact: (childId: string, contact: ContactInput) =>
    request<EmergencyContact>(`/children/${childId}/contacts`, { method: 'POST', ...json(contact) }),
  updateContact: (childId: string, contactId: string, contact: ContactInput) =>
    request<EmergencyContact>(`/children/${childId}/contacts/${contactId}`, { method: 'PUT', ...json(contact) }),
  removeContact: (childId: string, contactId: string) =>
    request<void>(`/children/${childId}/contacts/${contactId}`, { method: 'DELETE' }),
  createPairingCode: (childId: string) => request<PairingCode>(`/children/${childId}/pairing-code`, { method: 'POST' }),
  unpair: (childId: string) => request<void>(`/children/${childId}/devices`, { method: 'DELETE' }),
};
