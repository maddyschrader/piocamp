/**
 * Pure parsing rules for seed/colorado_camps.csv. No I/O here, so every rule is unit-tested
 * (seed/lib/parse.test.ts). The importer (seed/import-camps.ts) does the database work.
 */
import { slugify } from "../../src/lib/slug";

export const CSV_COLUMNS = [
  "name",
  "operator_type",
  "website",
  "city",
  "area",
  "address",
  "camp_types",
  "ages_published",
  "day_or_overnight",
  "schedule_notes",
  "accessibility_inclusion_notes",
  "scholarships",
  "source_url",
  "confidence",
  "last_checked",
] as const;

export type CsvRow = Record<(typeof CSV_COLUMNS)[number], string>;

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

/** "Denver Zoo – Summer Safari Camp" → camp "Denver Zoo", program "Summer Safari Camp". */
export function splitName(name: string): { campName: string; programName: string } {
  const parts = name.split(/\s+[–—]\s+/);
  if (parts.length >= 2) {
    return { campName: parts[0].trim(), programName: parts.slice(1).join(" – ").trim() };
  }
  return { campName: name.trim(), programName: name.trim() };
}

export function campSlug(name: string): string {
  return slugify(splitName(name).campName);
}

// ---------------------------------------------------------------------------
// Ages and grades
// ---------------------------------------------------------------------------

export type AgeRange = {
  minAge: number | null;
  maxAge: number | null;
  minGrade: number | null; // -1 = Pre-K, 0 = K
  maxGrade: number | null;
};

function gradeValue(token: string): number {
  const t = token.toLowerCase().replace(/-/g, "");
  if (t === "prek") return -1;
  if (t === "k") return 0;
  return Number.parseInt(t, 10);
}

/**
 * Parse the published ages text. Grade ranges go to min/max grade; age ranges to min/max age.
 * Anything we can't read confidently stays null (the original text is always shown).
 */
export function parseAges(text: string): AgeRange {
  const out: AgeRange = { minAge: null, maxAge: null, minGrade: null, maxGrade: null };
  let rest = text.trim();
  if (!rest) return out;

  // "5+" / "8+" → minimum age
  const plus = rest.match(/\b(\d{1,2})\+/);
  if (plus) {
    out.minAge = Number(plus[1]);
    rest = rest.replace(plus[0], " ");
  }

  if (/grade/i.test(rest)) {
    const tokens = [...rest.matchAll(/\b(pre-?k|k|\d{1,2})(?:st|nd|rd|th)?\b/gi)].map((m) => gradeValue(m[1]));
    const valid = tokens.filter((g) => Number.isFinite(g) && g >= -1 && g <= 12);
    if (valid.length >= 2) {
      out.minGrade = valid[0];
      out.maxGrade = Math.max(...valid.slice(1));
    }
    return out;
  }

  const range = rest.match(/\b(\d{1,2})\s*[–—-]\s*(\d{1,2})\b/);
  if (range) {
    const [a, b] = [Number(range[1]), Number(range[2])];
    if (a <= b && b <= 30) {
      out.minAge = a;
      out.maxAge = b;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Camp types (spec 6.2 list)
// ---------------------------------------------------------------------------

const TYPE_MAP: Record<string, string> = {
  stem: "STEM/Coding",
  science: "STEM/Coding",
  coding: "STEM/Coding",
  "arts & crafts": "Arts & Crafts",
  music: "Music",
  "theater & dance": "Theater & Dance",
  "performing arts": "Theater & Dance",
  "outdoor & nature": "Outdoor & Nature",
  animals: "Outdoor & Nature",
  adventure: "Specialty/Adventure",
  "specialty / adventure": "Specialty/Adventure",
  "general day camp": "Day camp general",
  overnight: "Overnight",
  sports: "Sports",
};

/** CSV types that intentionally map to no camp type (accessibility comes only from the notes column). */
const IGNORED_TYPES = new Set(["inclusion / adaptive"]);

export function mapCampTypes(raw: string): { campTypes: string[]; sports: string[]; unmapped: string[] } {
  const campTypes = new Set<string>();
  const sports = new Set<string>();
  const unmapped: string[] = [];
  for (const part of raw
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean)) {
    const key = part.toLowerCase();
    const sport = key.match(/^sports\s*\((.+)\)$/);
    if (sport) {
      campTypes.add("Sports");
      sports.add(sport[1].trim());
    } else if (TYPE_MAP[key]) {
      campTypes.add(TYPE_MAP[key]);
    } else if (!IGNORED_TYPES.has(key)) {
      unmapped.push(part);
    }
  }
  return { campTypes: [...campTypes], sports: [...sports], unmapped };
}

export function parseDayOrOvernight(raw: string): "day" | "overnight" | "both" | null {
  const parts = new Set(
    raw
      .toLowerCase()
      .split(";")
      .map((p) => p.trim()),
  );
  if (parts.has("day") && parts.has("overnight")) return "both";
  if (parts.has("day")) return "day";
  if (parts.has("overnight")) return "overnight";
  return null; // "check" or blank
}

// ---------------------------------------------------------------------------
// Accessibility: ONLY from accessibility_inclusion_notes, ONLY explicit wording.
// ---------------------------------------------------------------------------

const ADA_RULES: Array<{ feature: string; pattern: RegExp }> = [
  { feature: "wheelchair_accessible", pattern: /wheelchair/i },
  { feature: "accessible_restrooms", pattern: /accessible restroom/i },
  { feature: "sensory_friendly", pattern: /sensory|quiet space/i },
  { feature: "aide_allowed", pattern: /\b1:1\b|\baides?\b/i },
  { feature: "special_needs_trained", pattern: /trained in special needs|special needs trained/i },
  { feature: "allergy_aware", pattern: /nut[- ]free|allergy[- ]aware/i },
  { feature: "medication_admin", pattern: /medication/i },
  { feature: "asl_interpreter", pattern: /\bASL\b|interpreter/i },
  // A program described as being for kids with disabilities, or as adaptive/inclusive.
  {
    feature: "inclusion_program",
    pattern:
      /disabilit|adaptive|adapted activities|inclusive|inclusion|special healthcare needs|visually impaired|cerebral palsy/i,
  },
];

export function adaFeaturesFromNotes(notes: string): string[] {
  if (!notes.trim()) return [];
  return ADA_RULES.filter((r) => r.pattern.test(notes)).map((r) => r.feature);
}

// ---------------------------------------------------------------------------
// Scholarships / operator
// ---------------------------------------------------------------------------

/** Childcare-assistance wording (Colorado Child Care Assistance Program). Financial aid, not accessibility. */
const FINANCIAL_AID_NOTE = /\bCCAP\b/i;

/**
 * Split the accessibility notes column: parts about CCAP are financial aid and come out of the
 * accessibility notes. Notes are separated by ";".
 */
export function splitAccessibilityNotes(notes: string): { accessibility: string | null; financialAid: string | null } {
  const parts = notes
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);
  const aid = parts.filter((p) => FINANCIAL_AID_NOTE.test(p));
  const rest = parts.filter((p) => !FINANCIAL_AID_NOTE.test(p));
  return { accessibility: rest.length ? rest.join("; ") : null, financialAid: aid.length ? aid.join("; ") : null };
}

/** "Financial aid available": scholarships column says yes, or CCAP is accepted (either column). */
export function financialAid(
  scholarships: string,
  accessibilityNotes: string,
): { available: boolean; note: string | null } {
  const aidFromNotes = splitAccessibilityNotes(accessibilityNotes).financialAid;
  const available = /^yes\b|ccap/i.test(scholarships.trim()) || aidFromNotes !== null;
  const note = [scholarships.trim(), aidFromNotes].filter(Boolean).join(" — ") || null;
  return { available, note };
}

export function isNonprofit(operatorType: string): boolean {
  return /nonprofit/i.test(operatorType);
}

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------

/** Approximate city centers (used when there's no street address, and when Mapbox isn't configured). */
export const CITY_CENTERS: Record<string, { lat: number; lng: number }> = {
  denver: { lat: 39.7392, lng: -104.9903 },
  littleton: { lat: 39.6133, lng: -105.0166 },
  boulder: { lat: 40.015, lng: -105.2705 },
  aurora: { lat: 39.7294, lng: -104.8319 },
  "castle rock": { lat: 39.3722, lng: -104.8561 },
  arvada: { lat: 39.8028, lng: -105.0875 },
  lakewood: { lat: 39.7047, lng: -105.0814 },
  "woodland park": { lat: 38.9939, lng: -105.0569 },
  broomfield: { lat: 39.9205, lng: -105.0867 },
  westminster: { lat: 39.8367, lng: -105.0372 },
  longmont: { lat: 40.1672, lng: -105.1019 },
  evergreen: { lat: 39.6333, lng: -105.3172 },
  "commerce city": { lat: 39.8083, lng: -104.9339 },
};

const CITY_ALIASES: Record<string, string> = {
  "front range (multiple)": "denver",
  "denver metro": "denver",
  metro: "denver",
};

export type LocationPlan = {
  name: string;
  address: string | null;
  city: string | null;
  area: string | null;
  /** Text to send to the geocoder for an exact location, or null to use the city center. */
  geocodeQuery: string | null;
  /** City-center fallback; null when we don't know the city. */
  fallback: { lat: number; lng: number } | null;
  multiSite: boolean;
};

export function primaryCity(cityField: string): string | null {
  const first = cityField.split(";")[0]?.trim().toLowerCase() ?? "";
  const key = CITY_ALIASES[first] ?? first;
  return CITY_CENTERS[key] ? key : null;
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Decide how to place a camp on the map.
 *  - One street address (has a street number) → geocode it; exact.
 *  - A single named place ("Denver Zoo, City Park, Denver, CO") → geocode it; exact only if the geocoder finds it.
 *  - Lists of sites, admin offices, or no address → city center; approximate.
 */
export function planLocation(row: Pick<CsvRow, "city" | "area" | "address">): LocationPlan {
  const cityKey = primaryCity(row.city);
  const city = cityKey ? titleCase(cityKey) : row.city.trim() || null;
  const area = row.area.trim() || null;
  const address = row.address.trim() || null;
  const fallback = cityKey ? CITY_CENTERS[cityKey] : null;

  const cityIsMulti = row.city.includes(";") || /multiple|metro/i.test(row.city);
  const areaIsMulti = /^multiple/i.test(row.area.trim()) || row.area.split(/[,;]/).length > 2;

  let geocodeQuery: string | null = null;
  let siteName: string | null = null;

  if (address) {
    const [firstPart] = address.split(";");
    const paren = firstPart.match(/\(([^)]*)\)\s*$/);
    const label = paren?.[1]?.trim() ?? null;
    const clean = firstPart.replace(/\([^)]*\)\s*$/, "").trim();
    const isList = /\band\b/i.test(clean) || /rec centers/i.test(clean) || clean.split(",").length > 5;
    const isAdminOffice = label ? /admin/i.test(label) : false;
    if (!isList && !isAdminOffice) {
      geocodeQuery = /\bCO\b/.test(clean) || /colorado/i.test(clean) ? clean : `${clean}, Colorado`;
      if (label && !/\d{4}|list/i.test(label)) siteName = titleCase(label);
    }
  }

  const multiSite = !geocodeQuery && (cityIsMulti || areaIsMulti || (address !== null && geocodeQuery === null));
  const name = geocodeQuery
    ? (siteName ?? (area && !areaIsMulti ? area : "Main location"))
    : multiSite
      ? "Multiple / approximate location"
      : `${area ?? city ?? "Unknown"} (approximate)`;

  return { name, address, city, area, geocodeQuery, fallback, multiSite };
}
