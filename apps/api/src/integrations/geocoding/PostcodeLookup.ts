import type { Coordinates } from '@journeybuddy/shared';

export interface PostcodeResult {
  postcode: string;
  location: Coordinates;
  /** "Lozells, Birmingham" */
  area: string;
}

/** Turns a UK postcode into a location. Returns undefined when the postcode does not exist. */
export interface PostcodeLookup {
  lookup(postcode: string): Promise<PostcodeResult | undefined>;
}

interface PostcodesIoResponse {
  status: number;
  result?: { postcode: string; latitude: number | null; longitude: number | null; admin_ward?: string; admin_district?: string };
}

/**
 * postcodes.io: free, open-source, no account or key, built on ONS and Ordnance Survey open data.
 * Only the postcode is sent, never who the place belongs to. See ADR-0004.
 */
export class PostcodesIoLookup implements PostcodeLookup {
  constructor(
    private readonly baseUrl = 'https://api.postcodes.io',
    private readonly timeoutMs = 5000,
  ) {}

  async lookup(postcode: string): Promise<PostcodeResult | undefined> {
    const res = await fetch(`${this.baseUrl}/postcodes/${encodeURIComponent(postcode.replace(/\s+/g, ''))}`, {
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error(`postcodes.io responded ${res.status}`);
    const { result } = (await res.json()) as PostcodesIoResponse;
    if (!result || result.latitude == null || result.longitude == null) return undefined;
    const area = [result.admin_ward, result.admin_district].filter(Boolean).join(', ');
    return { postcode: result.postcode, location: { lat: result.latitude, lng: result.longitude }, area };
  }
}
