import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
import { describe, expect, it } from "vitest";
import {
  adaFeaturesFromNotes,
  campSlug,
  CSV_COLUMNS,
  financialAid,
  splitAccessibilityNotes,
  isNonprofit,
  mapCampTypes,
  parseAges,
  parseDayOrOvernight,
  planLocation,
  splitName,
  type CsvRow,
} from "./parse";

const rows: CsvRow[] = parse(readFileSync(join(__dirname, "..", "colorado_camps.csv"), "utf8"), {
  columns: true,
  skip_empty_lines: true,
});

describe("CSV file", () => {
  it("has 38 rows with exactly the expected columns", () => {
    expect(rows).toHaveLength(38);
    for (const r of rows) expect(Object.keys(r)).toEqual([...CSV_COLUMNS]);
  });

  it("gives every camp a unique slug", () => {
    const slugs = rows.map((r) => campSlug(r.name));
    expect(new Set(slugs).size).toBe(rows.length);
  });
});

describe("splitName", () => {
  it("splits camp and program on an en dash", () => {
    expect(splitName("Denver Zoo – Summer Safari Camp")).toEqual({
      campName: "Denver Zoo",
      programName: "Summer Safari Camp",
    });
  });
  it("keeps hyphens inside names", () => {
    expect(splitName("CU Science Discovery – K-8 Summer Camps")).toEqual({
      campName: "CU Science Discovery",
      programName: "K-8 Summer Camps",
    });
  });
  it("uses the whole name when there's no dash", () => {
    expect(splitName("Avid4 Adventure")).toEqual({ campName: "Avid4 Adventure", programName: "Avid4 Adventure" });
  });
});

describe("parseAges", () => {
  it.each([
    ["6–12", { minAge: 6, maxAge: 12, minGrade: null, maxGrade: null }],
    ["About 3–18 depending on camp", { minAge: 3, maxAge: 18, minGrade: null, maxGrade: null }],
    ["Youth (about 4–17; some programs older)", { minAge: 4, maxAge: 17, minGrade: null, maxGrade: null }],
    ["10–17 (Camp Amico Plus: 18–21)", { minAge: 10, maxAge: 17, minGrade: null, maxGrade: null }],
    ["8+", { minAge: 8, maxAge: null, minGrade: null, maxGrade: null }],
    ["Rising grades K–6 (full day); must be 5+ by camp week", { minAge: 5, maxAge: null, minGrade: 0, maxGrade: 6 }],
    ["Pre-K through grades 8–9 (varies by camp)", { minAge: null, maxAge: null, minGrade: -1, maxGrade: 9 }],
    ["PreK–12th grade", { minAge: null, maxAge: null, minGrade: -1, maxGrade: 12 }],
    ["Grades Pre-K–12", { minAge: null, maxAge: null, minGrade: -1, maxGrade: 12 }],
    ["Grades K–8 (plus high school classes)", { minAge: null, maxAge: null, minGrade: 0, maxGrade: 8 }],
    ["Children (check site)", { minAge: null, maxAge: null, minGrade: null, maxGrade: null }],
    ["Children and young adults", { minAge: null, maxAge: null, minGrade: null, maxGrade: null }],
    ["Check site", { minAge: null, maxAge: null, minGrade: null, maxGrade: null }],
    ["", { minAge: null, maxAge: null, minGrade: null, maxGrade: null }],
  ])("%s", (text, expected) => {
    expect(parseAges(text)).toEqual(expected);
  });

  it("parses something for every row that states a number", () => {
    for (const r of rows) {
      const a = parseAges(r.ages_published);
      const parsed = a.minAge !== null || a.minGrade !== null;
      expect(parsed, r.ages_published).toBe(/\d/.test(r.ages_published));
    }
  });
});

describe("mapCampTypes", () => {
  it("maps CSV types onto the spec's list", () => {
    expect(mapCampTypes("STEM;Animals;Outdoor & Nature")).toEqual({
      campTypes: ["STEM/Coding", "Outdoor & Nature"],
      sports: [],
      unmapped: [],
    });
  });
  it("keeps sub-sports", () => {
    expect(mapCampTypes("Sports (Sailing);Outdoor & Nature")).toEqual({
      campTypes: ["Sports", "Outdoor & Nature"],
      sports: ["sailing"],
      unmapped: [],
    });
  });
  it("never turns 'Inclusion / Adaptive' into a type or a feature", () => {
    expect(mapCampTypes("Inclusion / Adaptive;General Day Camp").campTypes).toEqual(["Day camp general"]);
  });
  it("reports types it doesn't know", () => {
    expect(mapCampTypes("Inclusion / Adaptive;Life Skills").unmapped).toEqual(["Life Skills"]);
  });
  it("gives every row except Colorado Center for the Blind at least one type", () => {
    const empty = rows.filter((r) => mapCampTypes(r.camp_types).campTypes.length === 0).map((r) => r.name);
    expect(empty).toEqual(["Colorado Center for the Blind – Summer Youth Programs"]);
  });
});

describe("parseDayOrOvernight", () => {
  it.each([
    ["day", "day"],
    ["overnight", "overnight"],
    ["day;overnight", "both"],
    ["check", null],
  ] as const)("%s → %s", (raw, expected) => expect(parseDayOrOvernight(raw)).toBe(expected));
});

describe("adaFeaturesFromNotes", () => {
  it("returns nothing for blank notes", () => expect(adaFeaturesFromNotes("")).toEqual([]));
  it("does not infer features from general welcome language", () => {
    expect(
      adaFeaturesFromNotes("All ability levels welcome; works with parents on accommodations per the ADA"),
    ).toEqual([]);
  });
  it("does not treat childcare-assistance notes as accessibility", () => {
    expect(adaFeaturesFromNotes("CCAP-approved")).toEqual([]);
  });
  it.each([
    "Offers camps for kids with disabilities",
    "For kids with cerebral palsy; adapted activities",
    "For blind and visually impaired youth",
    "Inclusive adaptive curriculum for children of all abilities",
  ])("marks '%s' as an inclusion program", (note) => {
    expect(adaFeaturesFromNotes(note)).toEqual(["inclusion_program"]);
  });
  it("picks up explicit features", () => {
    expect(adaFeaturesFromNotes("Wheelchair accessible; ASL interpreter on request; nut-free")).toEqual([
      "wheelchair_accessible",
      "allergy_aware",
      "asl_interpreter",
    ]);
  });
});

describe("financial aid", () => {
  it.each([
    ["yes", "", true],
    ["yes (Access to Awe Fund)", "", true],
    ["CCAP", "", true],
    ["", "CCAP-approved", true],
    ["maybe", "", false],
    ["free", "", false],
    ["", "", false],
  ] as const)("scholarships=%j notes=%j → %s", (sch, notes, expected) => {
    expect(financialAid(sch, notes).available).toBe(expected);
  });

  it("combines the scholarships text and the CCAP note", () => {
    expect(financialAid("CCAP", "Daily option CCAP-approved")).toEqual({
      available: true,
      note: "CCAP — Daily option CCAP-approved",
    });
  });

  it("moves CCAP out of the accessibility notes", () => {
    expect(splitAccessibilityNotes("CCAP-approved")).toEqual({ accessibility: null, financialAid: "CCAP-approved" });
    expect(splitAccessibilityNotes("Wheelchair accessible; CCAP-approved")).toEqual({
      accessibility: "Wheelchair accessible",
      financialAid: "CCAP-approved",
    });
    expect(splitAccessibilityNotes("For blind and visually impaired youth")).toEqual({
      accessibility: "For blind and visually impaired youth",
      financialAid: null,
    });
  });

  it("leaves no CCAP text in any camp's accessibility notes", () => {
    for (const r of rows)
      expect(splitAccessibilityNotes(r.accessibility_inclusion_notes).accessibility ?? "").not.toMatch(/CCAP/);
  });
});

describe("nonprofit", () => {
  it("detects nonprofits", () => {
    expect(isNonprofit("nonprofit zoo")).toBe(true);
    expect(isNonprofit("municipal")).toBe(false);
  });
});

describe("planLocation", () => {
  it("geocodes a single street address", () => {
    const p = planLocation({ city: "Denver", area: "City Park", address: "2001 Colorado Blvd, Denver, CO" });
    expect(p.geocodeQuery).toBe("2001 Colorado Blvd, Denver, CO");
    expect(p.name).toBe("City Park");
    expect(p.multiSite).toBe(false);
  });
  it("uses the site label for one site of many", () => {
    const p = planLocation({
      city: "Front Range (multiple)",
      area: "Boulder, Lafayette, Erie, Wash Park",
      address: "Westerly Creek Elementary, 8800 E 28th Ave, Denver (Central Park site); others vary",
    });
    expect(p.geocodeQuery).toBe("Westerly Creek Elementary, 8800 E 28th Ave, Denver, Colorado");
    expect(p.name).toBe("Central Park Site");
  });
  it("falls back to an approximate city for lists of sites", () => {
    const p = planLocation({
      city: "Denver;Littleton",
      area: "Cheesman Park;Chatfield",
      address: "York Street (Denver) and Chatfield Farms (Littleton)",
    });
    expect(p.geocodeQuery).toBeNull();
    expect(p.name).toBe("Multiple / approximate location");
    expect(p.fallback).not.toBeNull();
  });
  it("doesn't treat an admin office as the camp location", () => {
    const p = planLocation({ city: "Boulder", area: "Boulder", address: "1777 Broadway, Boulder, CO 80302 (admin)" });
    expect(p.geocodeQuery).toBeNull();
  });
  it("uses the city center when there's no address", () => {
    const p = planLocation({ city: "Lakewood", area: "Lakewood", address: "" });
    expect(p.geocodeQuery).toBeNull();
    expect(p.name).toBe("Lakewood (approximate)");
    expect(p.fallback).toEqual({ lat: 39.7047, lng: -105.0814 });
  });
  it("has no coordinates when the city is unknown", () => {
    const p = planLocation({ city: "Mountain setting (check)", area: "", address: "" });
    expect(p.fallback).toBeNull();
  });
  it("can place every row that names a known city", () => {
    const unplaced = rows.filter((r) => !planLocation(r).fallback).map((r) => r.city);
    expect(unplaced).toEqual(["Mountain setting (check)"]);
  });
});
