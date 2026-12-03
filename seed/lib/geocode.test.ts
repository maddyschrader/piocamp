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
