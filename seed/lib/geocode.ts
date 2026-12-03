/**
 * Geocoding for the camp import. Results are cached in seed/geocode-cache.json (public camp
 * addresses only) and committed, so re-running the import doesn't call any geocoder again.
 *
 * Default (no key needed): US Census geocoder for street addresses, then OpenStreetMap
 * Nominatim for named places ("Denver Zoo"). Mapbox is used instead if NEXT_PUBLIC_MAPBOX_TOKEN is set.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export type GeocodeResult = { lat: number; lng: number; placeType: string; relevance: number; matched: string };

export type GeocodeHint = { city?: string | null };

export interface Geocoder {
  readonly name: string;
  geocode(query: string, hint?: GeocodeHint): Promise<GeocodeResult | null>;
}

/** Denver, used to bias results toward the Front Range. */
const PROXIMITY = "-104.9903,39.7392";

type FetchLike = (
  url: string,
  init?: { headers?: Record<string, string> },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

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
  async geocode(query: string, hint?: GeocodeHint): Promise<GeocodeResult | null> {
    if (query in this.cache && this.cache[query]) return this.cache[query];
    const result = await this.inner.geocode(query, hint);
    if (!result && query in this.cache) return null; // still not found; nothing new to cache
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

/** Rough Colorado bounding box: anything outside is a wrong match. */
export function inColorado(lat: number, lng: number): boolean {
  return lat >= 36.9 && lat <= 41.1 && lng >= -109.1 && lng <= -102.0;
}

type CensusResponse = {
  result?: { addressMatches?: Array<{ matchedAddress: string; coordinates: { x: number; y: number } }> };
};

/** US Census Bureau geocoder: free, no key, street addresses only. */
export class CensusGeocoder implements Geocoder {
  readonly name = "us-census";
  constructor(private readonly fetchImpl: FetchLike = fetch) {}

  async geocode(query: string): Promise<GeocodeResult | null> {
    // Drop a leading place name ("Boulder Country Day School, 4820 Nautilus Ct N, …"); needs a street number.
    const address = query.replace(/^[^,\d][^,]*,\s*(?=\d)/, "");
    if (!/^\d+\s/.test(address)) return null;
    const url =
      "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress" +
      `?address=${encodeURIComponent(address)}&benchmark=Public_AR_Current&format=json`;
    const res = await this.fetchImpl(url);
    if (!res.ok) throw new Error(`Census geocoding failed (${res.status}) for "${address}"`);
    const m = ((await res.json()) as CensusResponse).result?.addressMatches?.[0];
    if (!m || !inColorado(m.coordinates.y, m.coordinates.x)) return null;
    return {
      lat: m.coordinates.y,
      lng: m.coordinates.x,
      placeType: "address",
      relevance: 1,
      matched: m.matchedAddress,
    };
  }
}

type NominatimResult = { lat: string; lon: string; category: string; addresstype: string; display_name: string };

const STREET_TYPES = new Set(["road", "street", "highway"]);
const AREA_TYPES = new Set([
  "city",
  "town",
  "village",
  "county",
  "state",
  "country",
  "municipality",
  "suburb",
  "neighbourhood",
  "postcode",
  "hamlet",
]);

/**
 * OpenStreetMap Nominatim: free, no key, finds named places. Usage policy: at most 1 request
 * per second and an identifying User-Agent, so calls are spaced out (results are cached anyway).
 */
export class NominatimGeocoder implements Geocoder {
  readonly name = "openstreetmap";
  private last = 0;
  constructor(
    private readonly fetchImpl: FetchLike = fetch,
    private readonly minIntervalMs = 1100,
  ) {}

  async geocode(query: string, hint?: GeocodeHint): Promise<GeocodeResult | null> {
    // OpenStreetMap matches "Place name, City" far better than long free text, so try that next.
    const first = query.split(",")[0].trim();
    const variants = [query];
    if (hint?.city && first.toLowerCase() !== hint.city.toLowerCase()) variants.push(`${first}, ${hint.city}`);
    for (const q of variants) {
      const r = await this.search(q);
      if (r) return r;
    }
    return null;
  }

  private async search(query: string): Promise<GeocodeResult | null> {
    const wait = this.last + this.minIntervalMs - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.last = Date.now();
    const url =
      "https://nominatim.openstreetmap.org/search" +
      `?q=${encodeURIComponent(query)}&format=jsonv2&limit=1&countrycodes=us&viewbox=-109.1,41.1,-102.0,36.9&bounded=1`;
    const res = await this.fetchImpl(url, { headers: { "User-Agent": "PioCamp-seed/1.0 (camp directory import)" } });
    if (!res.ok) throw new Error(`OpenStreetMap geocoding failed (${res.status}) for "${query}"`);
    const hit = ((await res.json()) as NominatimResult[])[0];
    if (!hit) return null;
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    if (!inColorado(lat, lng)) return null;
    // A match on just the street ("Pleasant Street") isn't the camp's location.
    const placeType = AREA_TYPES.has(hit.addresstype)
      ? "place"
      : hit.category === "highway" || STREET_TYPES.has(hit.addresstype)
        ? "street"
        : ["house", "building"].includes(hit.addresstype)
          ? "address"
          : "poi";
    return { lat, lng, placeType, relevance: 1, matched: hit.display_name };
  }
}

/** Tries each geocoder in turn and returns the first exact match (or the last answer). */
export class ChainGeocoder implements Geocoder {
  readonly name: string;
  constructor(private readonly chain: Geocoder[]) {
    this.name = chain.map((g) => g.name).join(" → ");
  }
  async geocode(query: string, hint?: GeocodeHint): Promise<GeocodeResult | null> {
    let last: GeocodeResult | null = null;
    for (const g of this.chain) {
      const r = await g.geocode(query, hint);
      if (isExactMatch(r)) return r;
      last = r ?? last;
    }
    return last;
  }
}
