/**
 * Seed fictional demo camps, families and registrations for testing booking flows.
 *
 *   npm run seed:demo
 *
 * Re-runnable: deletes all previous demo data (is_demo rows and @demo.piocamp.test users) first.
 * Refuses to run against a non-local database unless SEED_DEMO_PASSWORD is set, so demo
 * accounts never get a well-known password in production.
 */
import { adminClient, isLocalSupabase, must, type AdminClient } from "./lib/admin-client";
import { buildSessions } from "./lib/sessions";
import {
  commonQuestions,
  DEMO_EMAIL_DOMAIN,
  demoCamps,
  demoFamilies,
  demoRegistrations,
  demoSaved,
  fullSessions,
  HOLIDAY_WEEK,
  type DemoAddon,
} from "./demo-data";
import { commissionCents } from "../src/lib/pricing/commission";
import { slugify } from "../src/lib/slug";

const LOCAL_DEMO_PASSWORD = "piocamp-demo-2027";
const EARLY_BIRD_DEADLINE = "2027-03-31";
const REGISTRATION_OPENS = "2026-11-01T00:00:00-07:00";

type SessionRow = { id: string; start_date: string; price_cents: number; early_bird_price_cents: number | null };
type CampState = {
  id: string;
  commissionPct: number;
  programs: Map<
    string,
    { id: string; sessions: SessionRow[]; addons: Map<string, Map<DemoAddon["kind"], { id: string; price: number }>> }
  >;
};

function email(local: string) {
  return `${local}@${DEMO_EMAIL_DOMAIN}`;
}

async function deleteDemoUsers(db: AdminClient) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`list users: ${error.message}`);
    const demo = data.users.filter((u) => u.email?.endsWith(`@${DEMO_EMAIL_DOMAIN}`));
    for (const u of demo) {
      const { error: delError } = await db.auth.admin.deleteUser(u.id);
      if (delError) throw new Error(`delete user ${u.email}: ${delError.message}`);
    }
    if (data.users.length < 200) break;
    if (demo.length) page--; // the list shifted after deletions
  }
}

async function cleanup(db: AdminClient) {
  const camps = must(await db.from("camp_orgs").select("id").eq("is_demo", true), "list demo camps");
  const campIds = camps.map((c) => c.id);
  const programs = campIds.length
    ? must(await db.from("programs").select("id").in("camp_org_id", campIds), "list demo programs")
    : [];
  const sessions = programs.length
    ? must(
        await db
          .from("sessions")
          .select("id")
          .in(
            "program_id",
            programs.map((p) => p.id),
          ),
        "list demo sessions",
      )
    : [];
  const households = must(await db.from("households").select("id").eq("is_demo", true), "list demo households");
  const hhIds = households.map((h) => h.id);
  const children = hhIds.length
    ? must(await db.from("children").select("id").in("household_id", hhIds), "list demo children")
    : [];

  if (sessions.length)
    must(
      await db
        .from("registrations")
        .delete()
        .in(
          "session_id",
          sessions.map((s) => s.id),
        )
        .select("id"),
      "delete registrations",
    );
  if (children.length)
    must(
      await db
        .from("registrations")
        .delete()
        .in(
          "child_id",
          children.map((c) => c.id),
        )
        .select("id"),
      "delete registrations",
    );
  if (hhIds.length) {
    must(await db.from("orders").delete().in("household_id", hhIds).select("id"), "delete orders");
    must(await db.from("households").delete().in("id", hhIds).select("id"), "delete households");
  }
  if (campIds.length) must(await db.from("camp_orgs").delete().in("id", campIds).select("id"), "delete demo camps");
  await deleteDemoUsers(db);
}

async function createUser(
  db: AdminClient,
  password: string,
  address: string,
  fullName: string,
  portal: "family" | "camp" | "admin",
) {
  const { data, error } = await db.auth.admin.createUser({
    email: address,
    password,
    email_confirm: true,
    user_metadata: { portal, full_name: fullName },
  });
  if (error || !data.user) throw new Error(`create user ${address}: ${error?.message}`);
  return data.user.id;
}

async function ensureCommonQuestions(db: AdminClient): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const q of commonQuestions) {
    const existing = must(
      await db
        .from("questions")
        .select("id")
        .eq("scope", "common")
        .eq("key", q.key)
        .maybeSingle()
        .then((r) => ({ ...r, data: r.data ?? { id: "" } })),
      `find question ${q.key}`,
    );
    if (existing.id) {
      ids.set(q.key, existing.id);
      continue;
    }
    const row = must(
      await db
        .from("questions")
        .insert({
          scope: "common",
          key: q.key,
          label: q.label,
          type: q.type,
          options: "options" in q ? [...q.options] : null,
          required: q.required,
        })
        .select("id")
        .single(),
      `insert question ${q.key}`,
    );
    ids.set(q.key, row.id);
  }
  return ids;
}

async function seedCamps(db: AdminClient, password: string, commonIds: Map<string, string>) {
  const state = new Map<string, CampState>();

  for (const [index, c] of demoCamps.entries()) {
    const camp = must(
      await db
        .from("camp_orgs")
        .insert({
          name: c.name,
          slug: slugify(c.name),
          description: c.description,
          email: email(`hello.${c.key}`),
          phone: `303-555-01${String(50 + index).padStart(2, "0")}`,
          is_nonprofit: c.isNonprofit ?? false,
          has_financial_aid: c.hasFinancialAid ?? false,
          staff_ratio: c.staffRatio,
          license_number: c.programs.some((p) => p.licensedChildcare) ? `DEMO-LIC-${1000 + index}` : null,
          insurance_on_file: true,
          background_checks: true,
          status: "live",
          listing_status: "partner",
          is_demo: true,
          is_featured: index < 4,
        })
        .select("id")
        .single(),
      `insert ${c.name}`,
    );

    const commissionPct = c.commissionPct ?? 10;
    must(
      await db
        .from("camp_org_private")
        .update({ legal_name: `${c.name.replace("DEMO – ", "")} (fictional) LLC`, commission_pct: commissionPct })
        .eq("camp_org_id", camp.id)
        .select("camp_org_id"),
      "set commission",
    );

    // Owner (every camp), plus a manager and a staff member at Sunny Peaks for permission testing.
    const ownerId = await createUser(db, password, email(`owner.${c.key}`), `${c.key} Owner (demo)`, "camp");
    const staff: Array<{ user_id: string; role: "owner" | "manager" | "staff" }> = [
      { user_id: ownerId, role: "owner" },
    ];
    if (c.key === "sunny-peaks") {
      const managerId = await createUser(db, password, email(`manager.${c.key}`), "Sunny Peaks Manager (demo)", "camp");
      const staffId = await createUser(db, password, email(`staff.${c.key}`), "Sunny Peaks Counselor (demo)", "camp");
      must(
        await db.from("profiles").update({ role: "camp_manager" }).eq("id", managerId).select("id"),
        "set manager role",
      );
      must(await db.from("profiles").update({ role: "camp_staff" }).eq("id", staffId).select("id"), "set staff role");
      staff.push({ user_id: managerId, role: "manager" }, { user_id: staffId, role: "staff" });
    }
    must(
      await db
        .from("camp_staff")
        .insert(staff.map((s) => ({ ...s, camp_org_id: camp.id })))
        .select("user_id"),
      "insert camp staff",
    );

    const location = must(
      await db
        .from("locations")
        .insert({
          camp_org_id: camp.id,
          name: c.location.name,
          address: `100 Demo Way (fictional), ${c.location.neighborhood}, ${c.location.city}, CO`,
          city: c.location.city,
          area: c.location.neighborhood,
          lat: c.location.lat,
          lng: c.location.lng,
          location_precision: "exact",
          ada_features: c.location.adaFeatures ?? [],
          parking_notes: "Free street parking (demo).",
        })
        .select("id")
        .single(),
      "insert location",
    );

    must(
      await db
        .from("waivers")
        .insert({
          camp_org_id: camp.id,
          title: "Participation and release (DEMO)",
          body_md:
            "This is a **fictional waiver** for testing PioCamp. It is not a legal document.\n\nI give permission for my child to take part in camp activities.",
        })
        .select("id"),
      "insert waiver",
    );

    if (c.discounts?.length) {
      must(
        await db
          .from("discounts")
          .insert(
            c.discounts.map((d) => ({
              camp_org_id: camp.id,
              type: d.type,
              value_type: d.valueType,
              value: d.value,
              code: d.code ?? null,
              rules: (d.rules ?? {}) as Record<string, string | number | boolean>,
            })),
          )
          .select("id"),
        "insert discounts",
      );
    }

    const campState: CampState = { id: camp.id, commissionPct, programs: new Map() };

    for (const p of c.programs) {
      const program = must(
        await db
          .from("programs")
          .insert({
            camp_org_id: camp.id,
            location_id: location.id,
            name: p.name,
            slug: slugify(p.name),
            description: p.description,
            camp_types: p.campTypes,
            sports: p.sports ?? [],
            min_age: p.minAge,
            max_age: p.maxAge,
            ages_display: `Ages ${p.minAge}–${p.maxAge}`,
            day_or_overnight: p.dayOrOvernight,
            ada_features: p.adaFeatures ?? [],
            inclusion_notes: p.inclusionNotes ?? null,
            meals_provided: p.mealsProvided ?? false,
            transportation: p.transportation ?? false,
            licensed_childcare: p.licensedChildcare ?? false,
            what_to_bring: p.whatToBring,
            cancellation_policy: "Full refund up to 14 days before the session starts, minus a $25 fee. (Demo policy.)",
            status: "published",
            season: "summer_2027",
          })
          .select("id")
          .single(),
        `insert program ${p.name}`,
      );

      const plan = p.sessions;
      const built = buildSessions(plan, HOLIDAY_WEEK);
      const sessions = must(
        await db
          .from("sessions")
          .insert(
            built.map((s) => {
              const isFull = fullSessions.some(
                (f) => f.camp === c.key && f.program === p.name && f.week === s.start_date,
              );
              return {
                program_id: program.id,
                ...s,
                start_time: plan.startTime,
                end_time: plan.endTime,
                schedule_type: plan.scheduleType,
                capacity: plan.capacity,
                held_spots: isFull ? plan.capacity : 0,
                waitlist_capacity: plan.waitlistCapacity,
                early_bird_deadline: s.early_bird_price_cents ? EARLY_BIRD_DEADLINE : null,
                registration_opens_at: REGISTRATION_OPENS,
                registration_closes_at: `${s.start_date}T00:00:00-06:00`,
                status: "open",
              };
            }),
          )
          .select("id, start_date, price_cents, early_bird_price_cents"),
        `insert sessions ${p.name}`,
      );

      const addons = new Map<string, Map<DemoAddon["kind"], { id: string; price: number }>>();
      if (plan.addons?.length) {
        const rows = must(
          await db
            .from("session_addons")
            .insert(
              sessions.flatMap((s) =>
                plan.addons!.map((a) => ({
                  session_id: s.id,
                  kind: a.kind,
                  name: a.name,
                  price_cents: a.price * 100,
                  start_time: a.start ?? null,
                  end_time: a.end ?? null,
                  capacity: a.capacity ?? null,
                })),
              ),
            )
            .select("id, session_id, kind, price_cents"),
          "insert add-ons",
        );
        for (const r of rows) {
          if (!addons.has(r.session_id)) addons.set(r.session_id, new Map());
          addons.get(r.session_id)!.set(r.kind as DemoAddon["kind"], { id: r.id, price: r.price_cents });
        }
      }

      // Questions: common library ones (answered once per child) + this program's own.
      const links: Array<{ program_id: string; question_id: string; sort: number; required?: boolean }> = [
        { program_id: program.id, question_id: commonIds.get("photo_consent")!, sort: 1 },
        { program_id: program.id, question_id: commonIds.get("pickup_notes")!, sort: 2 },
      ];
      if (["sunny-peaks", "bright-futures", "front-range-explorers"].includes(c.key)) {
        links.push({ program_id: program.id, question_id: commonIds.get("swim_ability")!, sort: 0 });
      }
      for (const [i, q] of (p.questions ?? []).entries()) {
        const row = must(
          await db
            .from("questions")
            .insert({
              scope: "camp",
              camp_org_id: camp.id,
              label: q.label,
              type: q.type,
              options: q.options ?? null,
              required: q.required ?? false,
            })
            .select("id")
            .single(),
          "insert camp question",
        );
        links.push({ program_id: program.id, question_id: row.id, sort: 10 + i });
      }
      must(await db.from("program_questions").insert(links).select("program_id"), "link questions");

      campState.programs.set(p.name, { id: program.id, sessions, addons });
    }
    state.set(c.key, campState);
  }
  return state;
}

async function seedFamilies(db: AdminClient, password: string) {
  const families = new Map<string, { householdId: string; children: Map<string, string> }>();

  for (const f of demoFamilies) {
    const ownerName = `${f.owner.first} ${f.owner.last ?? f.last}`;
    const ownerId = await createUser(db, password, email(f.key), ownerName, "family");
    const household = must(
      await db
        .from("households")
        .insert({
          name: f.householdName,
          primary_address: `Demo address (fictional), ${f.neighborhood}, CO`,
          lat: f.lat,
          lng: f.lng,
          created_by: ownerId,
          is_demo: true,
        })
        .select("id")
        .single(),
      "insert household",
    );

    const guardians = [
      {
        household_id: household.id,
        user_id: ownerId,
        first: f.owner.first,
        last: f.owner.last ?? f.last,
        email: email(f.key),
        phone: f.owner.phone,
        relationship: "Parent",
        is_primary: true,
      },
    ];
    if (f.partner) {
      const partnerEmail = email(`${f.key}.partner`);
      const partnerId = await createUser(db, password, partnerEmail, `${f.partner.first} ${f.partner.last}`, "family");
      must(
        await db.from("profiles").update({ role: "family_member" }).eq("id", partnerId).select("id"),
        "set member role",
      );
      must(
        await db
          .from("household_members")
          .insert({ household_id: household.id, user_id: partnerId, role: "member" })
          .select("user_id"),
        "add partner",
      );
      guardians.push({
        household_id: household.id,
        user_id: partnerId,
        first: f.partner.first,
        last: f.partner.last,
        email: partnerEmail,
        phone: f.partner.phone,
        relationship: "Parent",
        is_primary: false,
      });
    }
    must(await db.from("guardians").insert(guardians).select("id"), "insert guardians");
    must(
      await db
        .from("emergency_contacts")
        .insert({
          household_id: household.id,
          name: f.emergency.name,
          phone: f.emergency.phone,
          relationship: f.emergency.relationship,
          can_pick_up: f.emergency.canPickUp,
        })
        .select("id"),
      "insert emergency contact",
    );
    if (f.pickup) {
      must(
        await db
          .from("authorized_pickups")
          .insert({ household_id: household.id, ...f.pickup })
          .select("id"),
        "insert pickup",
      );
    }
    must(
      await db
        .from("interest_flags")
        .insert({
          household_id: household.id,
          carpool_interest: f.interests.carpool,
          afterschool_interest: f.interests.afterschool,
        })
        .select("household_id"),
      "insert interests",
    );

    const children = new Map<string, string>();
    for (const ch of f.children) {
      const child = must(
        await db
          .from("children")
          .insert({
            household_id: household.id,
            first: ch.first,
            last: f.last,
            dob: ch.dob,
            grade: ch.grade,
            tshirt_size: ch.tshirt,
            color: ch.color,
            school: "Demo Elementary (fictional)",
          })
          .select("id")
          .single(),
        `insert child ${ch.first}`,
      );
      children.set(ch.first, child.id);
      if (ch.health) {
        const { error } = await db.rpc("upsert_child_health", {
          p_child: child.id,
          p_data: ch.health,
          p_mark_reviewed: true,
        });
        if (error) throw new Error(`health for ${ch.first}: ${error.message}`);
      }
    }
    families.set(f.key, { householdId: household.id, children });
  }
  return families;
}

async function seedRegistrations(
  db: AdminClient,
  camps: Map<string, CampState>,
  families: Map<string, { householdId: string; children: Map<string, string> }>,
) {
  type Line = {
    childId: string;
    sessionId: string;
    addonIds: string[];
    price: number;
    commission: number;
    status: "confirmed" | "waitlisted" | "cancelled";
  };
  const byFamily = new Map<string, Line[]>();

  for (const r of demoRegistrations) {
    const camp = camps.get(r.camp)!;
    const program = camp.programs.get(r.program)!;
    const session = program.sessions.find((s) => s.start_date === r.week);
    if (!session) throw new Error(`No session ${r.camp} / ${r.program} / ${r.week}`);
    const addonMap = program.addons.get(session.id);
    const addons = (r.addons ?? []).map((k) => addonMap?.get(k)).filter((a): a is { id: string; price: number } => !!a);
    // Demo registrations were "made" before the early-bird deadline.
    const price = (session.early_bird_price_cents ?? session.price_cents) + addons.reduce((sum, a) => sum + a.price, 0);
    const line: Line = {
      childId: families.get(r.family)!.children.get(r.child)!,
      sessionId: session.id,
      addonIds: addons.map((a) => a.id),
      price,
      commission: commissionCents(price, camp.commissionPct),
      status: r.status,
    };
    byFamily.set(r.family, [...(byFamily.get(r.family) ?? []), line]);
  }

  for (const [familyKey, lines] of byFamily) {
    const householdId = families.get(familyKey)!.householdId;
    for (const [status, orderStatus] of [
      ["confirmed", "paid"],
      ["cancelled", "refunded"],
    ] as const) {
      const group = lines.filter((l) => l.status === status);
      if (!group.length) continue;
      const order = must(
        await db
          .from("orders")
          .insert({
            household_id: householdId,
            total_cents: group.reduce((s, l) => s + l.price, 0),
            status: orderStatus,
          })
          .select("id")
          .single(),
        "insert order",
      );
      must(
        await db
          .from("registrations")
          .insert(
            group.map((l, i) => ({
              order_id: order.id,
              child_id: l.childId,
              session_id: l.sessionId,
              status: l.status === "cancelled" ? "refunded" : l.status,
              addon_ids: l.addonIds,
              price_cents: l.price,
              commission_cents: l.status === "cancelled" ? 0 : l.commission,
              stripe_payment_intent_id: `pi_demo_${order.id.slice(0, 8)}_${i}`,
              answers: { photo_consent: true },
            })),
          )
          .select("id"),
        "insert registrations",
      );
    }
    for (const l of lines.filter((x) => x.status === "waitlisted")) {
      must(
        await db
          .from("registrations")
          .insert({
            child_id: l.childId,
            session_id: l.sessionId,
            status: "waitlisted",
            price_cents: l.price,
            addon_ids: l.addonIds,
          })
          .select("id"),
        "insert waitlisted registration",
      );
      must(
        await db
          .from("waitlist_entries")
          .insert({ session_id: l.sessionId, child_id: l.childId, position: 1 })
          .select("id"),
        "insert waitlist entry",
      );
    }
  }
}

async function seedSaved(db: AdminClient, families: Map<string, { householdId: string }>) {
  for (const s of demoSaved) {
    const camp = must(
      await db
        .from("camp_orgs")
        .select("id, programs(id)")
        .eq("slug", s.campSlug)
        .maybeSingle()
        .then((r) => ({ ...r, data: r.data ?? { id: "", programs: [] } })),
      `find ${s.campSlug}`,
    );
    const programId = camp.programs[0]?.id;
    if (!programId) {
      console.warn(`⚠ Couldn't save ${s.campSlug}: not found (run npm run seed:camps first).`);
      continue;
    }
    must(
      await db
        .from("saved_camps")
        .insert({ household_id: families.get(s.family)!.householdId, program_id: programId })
        .select("program_id"),
      "save camp",
    );
  }
}

async function main() {
  const { client: db, url } = adminClient();
  const password = process.env.SEED_DEMO_PASSWORD ?? (isLocalSupabase(url) ? LOCAL_DEMO_PASSWORD : null);
  if (!password) {
    throw new Error("Refusing to create demo accounts on a non-local database without SEED_DEMO_PASSWORD set.");
  }

  console.log("Removing old demo data…");
  await cleanup(db);

  console.log("Creating demo camps…");
  const commonIds = await ensureCommonQuestions(db);
  const camps = await seedCamps(db, password, commonIds);

  console.log("Creating demo families…");
  const families = await seedFamilies(db, password);
  await seedRegistrations(db, camps, families);
  await seedSaved(db, families);

  // A demo admin for convenience.
  must(
    await db
      .from("admin_allowlist")
      .upsert({ email: email("admin") })
      .select("email"),
    "allow demo admin",
  );
  await createUser(db, password, email("admin"), "Demo Admin", "admin");

  const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const counts = [
    `camps: ${await count(db.from("camp_orgs").select("*", { count: "exact", head: true }).eq("is_demo", true))}`,
    `sessions: ${await count(db.from("sessions").select("*", { count: "exact", head: true }))}`,
    `families: ${await count(db.from("households").select("*", { count: "exact", head: true }).eq("is_demo", true))}`,
    `children: ${await count(db.from("children").select("*", { count: "exact", head: true }))}`,
    `registrations: ${await count(db.from("registrations").select("*", { count: "exact", head: true }))}`,
  ];
  console.log(`\n✓ Demo data ready (${counts.join(", ")}).`);
  console.log(
    `\nDemo sign-ins (password: ${isLocalSupabase(url) && !process.env.SEED_DEMO_PASSWORD ? LOCAL_DEMO_PASSWORD : "SEED_DEMO_PASSWORD"})`,
  );
  console.log(
    `  Families:  family1@${DEMO_EMAIL_DOMAIN} … family5@${DEMO_EMAIL_DOMAIN}  (family2.partner@… is a second guardian)`,
  );
  console.log(
    `  Camps:     owner.sunny-peaks@${DEMO_EMAIL_DOMAIN}, manager.sunny-peaks@…, staff.sunny-peaks@…, owner.<camp-key>@…`,
  );
  console.log(`  Admin:     admin@${DEMO_EMAIL_DOMAIN}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
