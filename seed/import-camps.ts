/**
 * Load seed/colorado_camps.csv into the database as unclaimed listings.
 *
 *   npm run seed:camps                 # uses seed/colorado_camps.csv
 *   npm run seed:camps -- path/to.csv  # any file with the same columns
 *
 * Safe to re-run: camps are upserted on a slug of the camp name. Camps that have been claimed
 * or become partners are never overwritten. Real camps get NO sessions, prices or spots.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
import { adminClient, must } from "./lib/admin-client";
import {
  CachedGeocoder,
  CensusGeocoder,
  ChainGeocoder,
  isExactMatch,
  MapboxGeocoder,
  NominatimGeocoder,
  NoGeocoder,
  type Geocoder,
} from "./lib/geocode";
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
} from "./lib/parse";
import { slugify } from "../src/lib/slug";

const CACHE_PATH = join(__dirname, "geocode-cache.json");

function blank(v: string): string | null {
  const t = v.trim();
  return t ? t : null;
}

function readCsv(path: string): CsvRow[] {
  const rows = parse(readFileSync(path, "utf8"), { columns: true, skip_empty_lines: true, trim: true }) as CsvRow[];
  const header = rows[0] ? Object.keys(rows[0]) : [];
  const missing = CSV_COLUMNS.filter((c) => !header.includes(c));
  if (missing.length) throw new Error(`CSV is missing columns: ${missing.join(", ")}`);
  return rows;
}

async function main() {
  const csvPath = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? join(__dirname, "colorado_camps.csv");
  const rows = readCsv(csvPath);
  const { client: db } = adminClient();

  // --offline: use only seed/geocode-cache.json (no network calls).
  const offline = process.argv.includes("--offline");
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const inner: Geocoder = offline
    ? new NoGeocoder()
    : token
      ? new MapboxGeocoder(token)
      : new ChainGeocoder([new CensusGeocoder(), new NominatimGeocoder()]);
  const geocoder = new CachedGeocoder(inner, CACHE_PATH);

  const report: Array<Record<string, string>> = [];
  const warnings: string[] = [];
  let skipped = 0;

  for (const row of rows) {
    const { campName, programName } = splitName(row.name);
    const slug = campSlug(row.name);

    const { data: existing, error: lookupError } = await db
      .from("camp_orgs")
      .select("id, listing_status, is_demo")
      .eq("slug", slug)
      .maybeSingle();
    if (lookupError) throw new Error(`look up ${slug}: ${lookupError.message}`);
    if (existing && (existing.listing_status !== "unclaimed" || existing.is_demo)) {
      console.log(`↷ ${campName}: ${existing.listing_status}, leaving it alone`);
      skipped++;
      continue;
    }

    const aid = financialAid(row.scholarships, row.accessibility_inclusion_notes);
    const accessNotes = splitAccessibilityNotes(row.accessibility_inclusion_notes).accessibility ?? "";

    // --- camp_orgs ---------------------------------------------------------
    const camp = must(
      await db
        .from("camp_orgs")
        .upsert(
          {
            slug,
            name: campName,
            website: blank(row.website),
            external_url: blank(row.website),
            source_url: blank(row.source_url),
            data_confidence: (blank(row.confidence) as "official site" | "directory listing" | null) ?? null,
            last_verified_at: blank(row.last_checked),
            operator_type: blank(row.operator_type),
            is_nonprofit: isNonprofit(row.operator_type),
            financial_aid_note: aid.note,
            has_financial_aid: aid.available,
            status: "live",
            listing_status: "unclaimed",
            is_demo: false,
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      `upsert camp ${slug}`,
    );

    // --- location ----------------------------------------------------------
    const plan = planLocation(row);
    let lat = plan.fallback?.lat ?? null;
    let lng = plan.fallback?.lng ?? null;
    let precision: "exact" | "approximate" | "unknown" = lat === null ? "unknown" : "approximate";
    if (plan.geocodeQuery) {
      const hit = await geocoder.geocode(plan.geocodeQuery, { city: plan.city });
      if (isExactMatch(hit)) {
        lat = hit.lat;
        lng = hit.lng;
        precision = "exact";
      } else if (!offline) {
        warnings.push(`${campName}: couldn't find "${plan.geocodeQuery}" exactly; using the city center.`);
      }
    }
    // Locations of unclaimed listings are rebuilt on every run.
    must(await db.from("locations").delete().eq("camp_org_id", camp.id).select("id"), `clear locations ${slug}`);
    const location = must(
      await db
        .from("locations")
        .insert({
          camp_org_id: camp.id,
          name: precision === "exact" ? plan.name : plan.multiSite ? "Multiple / approximate location" : plan.name,
          address: plan.address,
          city: plan.city,
          area: plan.area,
          lat,
          lng,
          location_precision: precision,
        })
        .select("id")
        .single(),
      `insert location ${slug}`,
    );

    // --- program -----------------------------------------------------------
    const ages = parseAges(row.ages_published);
    const types = mapCampTypes(row.camp_types);
    const dayOrOvernight = parseDayOrOvernight(row.day_or_overnight);
    if (dayOrOvernight === "overnight" || dayOrOvernight === "both") {
      if (!types.campTypes.includes("Overnight")) types.campTypes.push("Overnight");
    }
    for (const t of types.unmapped)
      warnings.push(`${campName}: camp type "${t}" isn't in the PioCamp type list (ignored).`);
    const ada = adaFeaturesFromNotes(accessNotes);

    must(
      await db
        .from("programs")
        .upsert(
          {
            camp_org_id: camp.id,
            location_id: location.id,
            name: programName,
            slug: slugify(programName) || "camp",
            camp_types: types.campTypes,
            sports: types.sports,
            min_age: ages.minAge,
            max_age: ages.maxAge,
            min_grade: ages.minGrade,
            max_grade: ages.maxGrade,
            ages_display: blank(row.ages_published),
            day_or_overnight: dayOrOvernight,
            inclusion_notes: blank(accessNotes),
            ada_features: ada,
            schedule_notes: blank(row.schedule_notes),
            status: "published",
            season: "summer_2027",
          },
          { onConflict: "camp_org_id,slug" },
        )
        .select("id")
        .single(),
      `upsert program ${slug}`,
    );

    report.push({
      camp: campName.slice(0, 38),
      ages:
        ages.minAge !== null
          ? `${ages.minAge}–${ages.maxAge ?? "+"}`
          : ages.minGrade !== null
            ? `gr ${ages.minGrade === -1 ? "PK" : ages.minGrade === 0 ? "K" : ages.minGrade}–${ages.maxGrade}`
            : "(text)",
      types: types.campTypes.join(", ").slice(0, 40),
      access: ada.join(", ") || "—",
      map: precision,
    });
  }

  if (!offline) geocoder.save();

  console.table(report);
  for (const w of warnings) console.warn(`⚠ ${w}`);
  console.log(
    `\n✓ Imported ${report.length} camps from ${csvPath}${skipped ? ` (${skipped} claimed/partner camps left alone)` : ""}.`,
  );
  console.log(`  Geocoder: ${geocoder.name}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
