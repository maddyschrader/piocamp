/**
 * Geocoding for the camp import. Mapbox when NEXT_PUBLIC_MAPBOX_TOKEN is set; results are cached in
 * seed/geocode-cache.json (public addresses only) so re-running the import doesn't call Mapbox again.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export type GeocodeResult = { lat: number; lng: number; placeType: string; relevance: number; matched: string };

export interface Geocoder {
  readonly name: string;
  geocode(query: string): Promise<GeocodeResult | null>;
}

/** Denver, used to bias results toward the Front Range. */
const PROXIMITY = "-104.9903,39.7392";

type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

type MapboxResponse = {
  features?: Array<{ center: [number, number]; place_type: string[]; relevance: number; place_name: string }>;
};

/** Mapbox Geocoding v5 (supports POIs such as "Denver Zoo"). */
export class MapboxGeocoder implements Geocoder {
  readonly name = "mapbox";
  constructor(
    private readonly token: string,
    private readonly fetchImpl: FetchLike = fetch,
  ) {}

  async geocode(query: string): Promise<GeocodeResult | null> {
    const url =
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json` +
      `?country=us&proximity=${PROXIMITY}&types=address,poi,place,locality,neighborhood&limit=1&access_token=${this.token}`;
    const res = await this.fetchImpl(url);
    if (!res.ok) throw new Error(`Mapbox geocoding failed (${res.status}) for "${query}"`);
    const body = (await res.json()) as MapboxResponse;
    const f = body.features?.[0];
    if (!f) return null;
    return {
      lng: f.center[0],
      lat: f.center[1],
      placeType: f.place_type[0] ?? "unknown",
      relevance: f.relevance,
      matched: f.place_name,
    };
  }
}

/** Wraps a geocoder with a JSON file cache. */
export class CachedGeocoder implements Geocoder {
  readonly name: string;
  private cache: Record<string, GeocodeResult | null>;
  private dirty = false;
  constructor(
    private readonly inner: Geocoder,
    private readonly path: string,
  ) {
    this.name = `${inner.name} (cached)`;
    this.cache = existsSync(path)
      ? (JSON.parse(readFileSync(path, "utf8")) as Record<string, GeocodeResult | null>)
      : {};
  }
  async geocode(query: string): Promise<GeocodeResult | null> {
    if (query in this.cache) return this.cache[query];
    const result = await this.inner.geocode(query);
    this.cache[query] = result;
    this.dirty = true;
    return result;
  }
  save() {
    if (!this.dirty) return;
    const sorted = Object.fromEntries(Object.entries(this.cache).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(this.path, JSON.stringify(sorted, null, 2) + "\n");
  }
}

/** Used when no Mapbox token is configured: every camp gets its approximate city center. */
export class NoGeocoder implements Geocoder {
  readonly name = "none (approximate city centers)";
  async geocode(): Promise<GeocodeResult | null> {
    return null;
  }
}

/** A geocoder result is precise enough to call "exact" only at address or POI level with decent relevance. */
export function isExactMatch(r: GeocodeResult | null): r is GeocodeResult {
  return !!r && (r.placeType === "address" || r.placeType === "poi") && r.relevance >= 0.8;
}
