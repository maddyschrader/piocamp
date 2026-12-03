import { describe, expect, it } from "vitest";
import { isExactMatch, MapboxGeocoder } from "./geocode";

const fakeFetch =
  (body: unknown, ok = true) =>
  async () => ({ ok, status: ok ? 200 : 401, json: async () => body });

describe("MapboxGeocoder (mocked, no network)", () => {
  it("reads the first feature", async () => {
    const g = new MapboxGeocoder(
      "test-token",
      fakeFetch({
        features: [
          { center: [-104.95, 39.75], place_type: ["poi"], relevance: 0.97, place_name: "Denver Zoo, Denver" },
        ],
      }),
    );
    expect(await g.geocode("Denver Zoo")).toEqual({
      lat: 39.75,
      lng: -104.95,
      placeType: "poi",
      relevance: 0.97,
      matched: "Denver Zoo, Denver",
    });
  });

  it("returns null when nothing matches", async () => {
    const g = new MapboxGeocoder("t", fakeFetch({ features: [] }));
    expect(await g.geocode("nowhere")).toBeNull();
  });

  it("throws on API errors so a bad token is noticed", async () => {
    const g = new MapboxGeocoder("bad", fakeFetch({}, false));
    await expect(g.geocode("x")).rejects.toThrow(/401/);
  });
});

describe("isExactMatch", () => {
  const base = { lat: 0, lng: 0, matched: "" };
  it("accepts confident address and POI matches", () => {
    expect(isExactMatch({ ...base, placeType: "address", relevance: 0.9 })).toBe(true);
    expect(isExactMatch({ ...base, placeType: "poi", relevance: 1 })).toBe(true);
  });
  it("rejects city-level or weak matches", () => {
    expect(isExactMatch({ ...base, placeType: "place", relevance: 1 })).toBe(false);
    expect(isExactMatch({ ...base, placeType: "address", relevance: 0.5 })).toBe(false);
    expect(isExactMatch(null)).toBe(false);
  });
});

describe("free geocoders (mocked, no network)", () => {
  it("Census reads coordinates and skips queries without a street number", async () => {
    const { CensusGeocoder } = await import("./geocode");
    const g = new CensusGeocoder(
      fakeFetch({
        result: {
          addressMatches: [{ matchedAddress: "2001 COLORADO BLVD, DENVER, CO", coordinates: { x: -104.94, y: 39.74 } }],
        },
      }),
    );
    expect(await g.geocode("Denver Museum, 2001 Colorado Blvd, Denver, CO")).toMatchObject({
      lat: 39.74,
      lng: -104.94,
      placeType: "address",
    });
    expect(await g.geocode("Denver Zoo, City Park, Denver, CO")).toBeNull();
  });

  it("OpenStreetMap: street-only matches aren't exact; matches outside Colorado are rejected", async () => {
    const { NominatimGeocoder } = await import("./geocode");
    const street = new NominatimGeocoder(
      fakeFetch([
        {
          lat: "40.0",
          lon: "-105.27",
          category: "highway",
          addresstype: "residential",
          display_name: "Pleasant Street",
        },
      ]),
      0,
    );
    expect(isExactMatch(await street.geocode("1835 Pleasant St, Boulder"))).toBe(false);
    const ohio = new NominatimGeocoder(
      fakeFetch([
        { lat: "40.0", lon: "-83.0", category: "tourism", addresstype: "tourism", display_name: "Columbus Zoo" },
      ]),
      0,
    );
    expect(await ohio.geocode("Zoo")).toBeNull();
    const zoo = new NominatimGeocoder(
      fakeFetch([
        { lat: "39.749", lon: "-104.950", category: "tourism", addresstype: "tourism", display_name: "Denver Zoo" },
      ]),
      0,
    );
    expect(isExactMatch(await zoo.geocode("Denver Zoo, Denver"))).toBe(true);
  });

  it("retries OpenStreetMap with 'place, city'", async () => {
    const { NominatimGeocoder } = await import("./geocode");
    const urls: string[] = [];
    const fetchImpl = async (url: string) => {
      urls.push(decodeURIComponent(url));
      const hit =
        urls.length === 2
          ? [
              {
                lat: "39.68",
                lon: "-104.96",
                category: "leisure",
                addresstype: "leisure",
                display_name: "Ritchie Center",
              },
            ]
          : [];
      return { ok: true, status: 200, json: async () => hit };
    };
    const g = new NominatimGeocoder(fetchImpl, 0);
    expect(await g.geocode("Ritchie Center, University of Denver, Colorado", { city: "Denver" })).toMatchObject({
      lat: 39.68,
    });
    expect(urls[1]).toContain("q=Ritchie Center, Denver");
  });
});
