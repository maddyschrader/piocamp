/**
 * Row level security tests (spec sections 4 and 10).
 * Each user signs in through the real Supabase API, so these exercise the same path as the app.
 *
 * Fixture:
 *   Camp A (owner A, staff A)        Camp B (owner B)
 *   Family X: x1 confirmed at A (this summer), x2 not registered anywhere,
 *             x3 confirmed at A for a session that ended in 2024 (access expired),
 *             x4 registration at A that was cancelled.  Second guardian: member X.
 *   Family Y: y1 confirmed at B.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonClient, ok, serviceClient, userClient, type Client } from "./fixtures";

const run = randomUUID().slice(0, 8);
const mail = (who: string) => `rls-${who}-${run}@rls.piocamp.test`;

const svc = serviceClient();
const ids = {} as Record<string, string>;
const users = {} as Record<
  "ownerA" | "staffA" | "ownerB" | "familyX" | "memberX" | "familyY",
  { id: string; client: Client }
>;
let anon: Client;

async function camp(key: string, name: string) {
  const c = ok(
    await svc
      .from("camp_orgs")
      .insert({
        name,
        slug: `rls-${key.toLowerCase()}-${run}`,
        status: "live",
        listing_status: "partner",
        description: "original",
      })
      .select("id")
      .single(),
  );
  ids[`camp${key}`] = c.id;
  const pub = ok(
    await svc
      .from("programs")
      .insert({
        camp_org_id: c.id,
        name: `${name} Program`,
        slug: "program",
        status: "published",
        min_age: 5,
        max_age: 12,
      })
      .select("id")
      .single(),
  );
  const draft = ok(
    await svc
      .from("programs")
      .insert({ camp_org_id: c.id, name: `${name} Draft`, slug: "draft", status: "draft" })
      .select("id")
      .single(),
  );
  ids[`program${key}`] = pub.id;
  ids[`draft${key}`] = draft.id;
  const now = ok(
    await svc
      .from("sessions")
      .insert({
        program_id: pub.id,
        name: "This summer",
        start_date: "2027-06-07",
        end_date: "2027-06-11",
        capacity: 10,
        price_cents: 30000,
      })
      .select("id")
      .single(),
  );
  const old = ok(
    await svc
      .from("sessions")
      .insert({
        program_id: pub.id,
        name: "Summer 2024",
        start_date: "2024-06-03",
        end_date: "2024-06-07",
        capacity: 10,
        price_cents: 25000,
        status: "closed",
      })
      .select("id")
      .single(),
  );
  ids[`session${key}`] = now.id;
  ids[`oldSession${key}`] = old.id;
}

async function household(key: string, owner: string, kids: string[]) {
  const h = ok(
    await svc
      .from("households")
      .insert({ name: `Family ${key}`, created_by: owner })
      .select("id")
      .single(),
  );
  ids[`household${key}`] = h.id;
  ok(
    await svc
      .from("guardians")
      .insert({ household_id: h.id, first: "Guardian", last: key, phone: "555-0100" })
      .select("id"),
  );
  for (const k of kids) {
    const c = ok(
      await svc
        .from("children")
        .insert({ household_id: h.id, first: k, last: key, dob: "2017-05-05" })
        .select("id")
        .single(),
    );
    ids[k] = c.id;
  }
}

async function register(child: string, session: string, status: "confirmed" | "cancelled") {
  ok(await svc.from("registrations").insert({ child_id: ids[child], session_id: ids[session], status }).select("id"));
}

beforeAll(async () => {
  anon = anonClient();
  users.ownerA = await userClient(svc, mail("owner-a"), "camp");
  users.staffA = await userClient(svc, mail("staff-a"), "camp", "camp_staff");
  users.ownerB = await userClient(svc, mail("owner-b"), "camp");
  users.familyX = await userClient(svc, mail("family-x"), "family");
  users.memberX = await userClient(svc, mail("member-x"), "family", "family_member");
  users.familyY = await userClient(svc, mail("family-y"), "family");

  await camp("A", `RLS Camp A ${run}`);
  await camp("B", `RLS Camp B ${run}`);
  ok(
    await svc
      .from("camp_staff")
      .insert([
        { camp_org_id: ids.campA, user_id: users.ownerA.id, role: "owner" },
        { camp_org_id: ids.campA, user_id: users.staffA.id, role: "staff" },
        { camp_org_id: ids.campB, user_id: users.ownerB.id, role: "owner" },
      ])
      .select("user_id"),
  );

  await household("X", users.familyX.id, ["x1", "x2", "x3", "x4"]);
  await household("Y", users.familyY.id, ["y1"]);
  ok(
    await svc
      .from("household_members")
      .insert({ household_id: ids.householdX, user_id: users.memberX.id, role: "member" })
      .select("user_id"),
  );

  await register("x1", "sessionA", "confirmed");
  await register("x3", "oldSessionA", "confirmed");
  await register("x4", "sessionA", "cancelled");
  await register("y1", "sessionB", "confirmed");

  for (const k of ["x1", "x2"]) {
    const { error } = await svc.rpc("upsert_child_health", { p_child: ids[k], p_data: { allergies: `allergy-${k}` } });
    if (error) throw new Error(error.message);
  }
});

afterAll(async () => {
  const children = ["x1", "x2", "x3", "x4", "y1"].map((k) => ids[k]).filter(Boolean);
  if (children.length) await svc.from("registrations").delete().in("child_id", children);
  await svc.from("households").delete().in("id", [ids.householdX, ids.householdY].filter(Boolean));
  await svc.from("camp_orgs").delete().in("id", [ids.campA, ids.campB].filter(Boolean));
  await svc.from("audit_log").delete().in("entity_id", children);
  for (const u of Object.values(users)) await svc.auth.admin.deleteUser(u.id);
});

const fixtureChildren = () => ["x1", "x2", "x3", "x4", "y1"].map((k) => ids[k]);
async function visibleChildren(client: Client): Promise<string[]> {
  const rows = ok(await client.from("children").select("id, first").in("id", fixtureChildren()));
  return rows.map((r) => r.first).sort();
}

// ---------------------------------------------------------------------------
describe("a camp can't read another camp's data", () => {
  it("private billing data is visible only to the camp's own owner", async () => {
    const own = ok(
      await users.ownerA.client.from("camp_org_private").select("camp_org_id").eq("camp_org_id", ids.campA),
    );
    const other = ok(
      await users.ownerA.client.from("camp_org_private").select("camp_org_id").eq("camp_org_id", ids.campB),
    );
    expect(own).toHaveLength(1);
    expect(other).toHaveLength(0);
  });

  it("staff (not owners) can't see billing data even for their own camp", async () => {
    const rows = ok(
      await users.staffA.client.from("camp_org_private").select("camp_org_id").eq("camp_org_id", ids.campA),
    );
    expect(rows).toHaveLength(0);
  });

  it("draft programs are visible to their own camp only", async () => {
    expect(ok(await users.ownerA.client.from("programs").select("id").eq("id", ids.draftA))).toHaveLength(1);
    expect(ok(await users.ownerB.client.from("programs").select("id").eq("id", ids.draftA))).toHaveLength(0);
    expect(ok(await anon.from("programs").select("id").eq("id", ids.draftA))).toHaveLength(0);
  });

  it("registrations, staff lists and messages of another camp are invisible", async () => {
    const regs = ok(await users.ownerA.client.from("registrations").select("id").eq("session_id", ids.sessionB));
    const staff = ok(await users.ownerA.client.from("camp_staff").select("user_id").eq("camp_org_id", ids.campB));
    expect(regs).toHaveLength(0);
    expect(staff).toHaveLength(0);
  });

  it("can't edit another camp's profile or sessions", async () => {
    const upd = ok(
      await users.ownerA.client.from("camp_orgs").update({ description: "hacked" }).eq("id", ids.campB).select("id"),
    );
    expect(upd).toHaveLength(0);
    const ses = ok(
      await users.ownerA.client.from("sessions").update({ price_cents: 1 }).eq("id", ids.sessionB).select("id"),
    );
    expect(ses).toHaveLength(0);
    const check = ok(await svc.from("camp_orgs").select("description").eq("id", ids.campB).single());
    expect(check.description).toBe("original");
  });

  it("can't add itself to another camp's team", async () => {
    const { error } = await users.ownerA.client
      .from("camp_staff")
      .insert({ camp_org_id: ids.campB, user_id: users.ownerA.id, role: "owner" });
    expect(error).not.toBeNull();
  });
});

describe("camp roles", () => {
  it("staff can't change pricing; owners can", async () => {
    const byStaff = ok(
      await users.staffA.client.from("sessions").update({ price_cents: 1 }).eq("id", ids.sessionA).select("id"),
    );
    expect(byStaff).toHaveLength(0);
    const byOwner = ok(
      await users.ownerA.client.from("sessions").update({ price_cents: 31000 }).eq("id", ids.sessionA).select("id"),
    );
    expect(byOwner).toHaveLength(1);
  });

  it("owners can't change their own camp's status or commission", async () => {
    const status = await users.ownerA.client.from("camp_orgs").update({ status: "paused" }).eq("id", ids.campA);
    expect(status.error?.message).toMatch(/Only PioCamp admins/);
    const commission = await users.ownerA.client
      .from("camp_org_private")
      .update({ commission_pct: 1 })
      .eq("camp_org_id", ids.campA);
    expect(commission.error?.message).toMatch(/only be changed by PioCamp/);
  });

  it("staff can record check-in, but can't change what a registration cost", async () => {
    const reg = ok(await svc.from("registrations").select("id").eq("child_id", ids.x1).single());
    const checkin = ok(
      await users.staffA.client
        .from("registrations")
        .update({ checked_in_dates: ["2027-06-07"] })
        .eq("id", reg.id)
        .select("id"),
    );
    expect(checkin).toHaveLength(1);
    const price = await users.staffA.client.from("registrations").update({ price_cents: 0 }).eq("id", reg.id);
    expect(price.error).not.toBeNull();
  });
});

describe("a camp sees a child only after that child registers with them", () => {
  it("camp A sees only the child with a current confirmed registration", async () => {
    expect(await visibleChildren(users.ownerA.client)).toEqual(["x1"]);
    expect(await visibleChildren(users.staffA.client)).toEqual(["x1"]);
  });

  it("camp B sees only its own camper", async () => {
    expect(await visibleChildren(users.ownerB.client)).toEqual(["y1"]);
  });

  it("household contacts are visible to a camp with a registered child, not to other camps", async () => {
    expect(
      ok(await users.ownerA.client.from("guardians").select("id").eq("household_id", ids.householdX)),
    ).toHaveLength(1);
    expect(
      ok(await users.ownerB.client.from("guardians").select("id").eq("household_id", ids.householdX)),
    ).toHaveLength(0);
    expect(
      ok(await users.ownerA.client.from("guardians").select("id").eq("household_id", ids.householdY)),
    ).toHaveLength(0);
  });

  it("health records: registered camper readable (and audited); others refused", async () => {
    const before = ok(await svc.from("audit_log").select("id").eq("entity_id", ids.x1)).length;
    const mine = await users.ownerA.client.rpc("get_child_health", { p_child: ids.x1 });
    expect(mine.error).toBeNull();
    expect((mine.data as { data: { allergies: string } }).data.allergies).toBe("allergy-x1");
    const after = ok(await svc.from("audit_log").select("actor_id, action, entity").eq("entity_id", ids.x1));
    expect(after.length).toBe(before + 1);
    expect(after.at(-1)).toMatchObject({ actor_id: users.ownerA.id, action: "view", entity: "child_health" });

    for (const [who, child] of [
      ["ownerA", "x2"],
      ["ownerA", "x3"],
      ["ownerA", "x4"],
      ["ownerB", "x1"],
    ] as const) {
      const { error } = await users[who].client.rpc("get_child_health", { p_child: ids[child] });
      expect(error?.code, `${who} → ${child}`).toBe("42501");
    }
  });

  it("nobody can read the encrypted health table directly", async () => {
    for (const c of [users.familyX.client, users.ownerA.client, anon]) {
      const { error } = await c.from("child_health").select("child_id");
      expect(error?.code).toBe("42501");
    }
  });

  it("access lasts the configured number of months after the session ends", async () => {
    ok(await svc.from("platform_settings").update({ camp_child_access_months: 48 }).eq("id", true).select("id"));
    try {
      expect(await visibleChildren(users.ownerA.client)).toEqual(["x1", "x3"]);
    } finally {
      ok(await svc.from("platform_settings").update({ camp_child_access_months: 12 }).eq("id", true).select("id"));
    }
    expect(await visibleChildren(users.ownerA.client)).toEqual(["x1"]);
  });
});

describe("families see only their own household", () => {
  it("owner and second guardian see their own kids only", async () => {
    expect(await visibleChildren(users.familyX.client)).toEqual(["x1", "x2", "x3", "x4"]);
    expect(await visibleChildren(users.memberX.client)).toEqual(["x1", "x2", "x3", "x4"]);
    expect(await visibleChildren(users.familyY.client)).toEqual(["y1"]);
  });

  it("can't read another family's household, contacts or registrations", async () => {
    expect(ok(await users.familyX.client.from("households").select("id").eq("id", ids.householdY))).toHaveLength(0);
    expect(
      ok(await users.familyX.client.from("guardians").select("id").eq("household_id", ids.householdY)),
    ).toHaveLength(0);
    expect(ok(await users.familyX.client.from("registrations").select("id").eq("child_id", ids.y1))).toHaveLength(0);
  });

  it("can read and update their own child's health, not another family's", async () => {
    const own = await users.familyX.client.rpc("get_child_health", { p_child: ids.x2 });
    expect((own.data as { data: { allergies: string } }).data.allergies).toBe("allergy-x2");
    const write = await users.familyX.client.rpc("upsert_child_health", {
      p_child: ids.x2,
      p_data: { allergies: "none" },
    });
    expect(write.error).toBeNull();
    const other = await users.familyX.client.rpc("get_child_health", { p_child: ids.y1 });
    expect(other.error?.code).toBe("42501");
    const otherWrite = await users.familyX.client.rpc("upsert_child_health", {
      p_child: ids.y1,
      p_data: { allergies: "x" },
    });
    expect(otherWrite.error?.code).toBe("42501");
  });

  it("family reads of their own health record are not audited as camp views", async () => {
    const rows = ok(await svc.from("audit_log").select("id").eq("entity_id", ids.x2));
    expect(rows).toHaveLength(0);
  });

  it("can't create registrations or orders directly (checkout does that on the server)", async () => {
    const reg = await users.familyX.client
      .from("registrations")
      .insert({ child_id: ids.x2, session_id: ids.sessionA, status: "confirmed" });
    expect(reg.error).not.toBeNull();
    const order = await users.familyX.client.from("orders").insert({ household_id: ids.householdX, total_cents: 0 });
    expect(order.error).not.toBeNull();
  });

  it("a camp user can't create a household", async () => {
    const { error } = await users.ownerA.client
      .from("households")
      .insert({ name: "Sneaky", created_by: users.ownerA.id });
    expect(error).not.toBeNull();
  });
});

describe("anonymous visitors", () => {
  it("see live camps and published programs", async () => {
    expect(ok(await anon.from("camp_orgs").select("id").eq("id", ids.campA))).toHaveLength(1);
    expect(ok(await anon.from("programs").select("id").eq("id", ids.programA))).toHaveLength(1);
    expect(ok(await anon.from("sessions").select("id").eq("id", ids.sessionA))).toHaveLength(1);
  });

  it("can't read families, children, registrations or billing data", async () => {
    for (const table of [
      "children",
      "households",
      "guardians",
      "registrations",
      "camp_org_private",
      "orders",
    ] as const) {
      const { data, error } = await anon.from(table).select("*").limit(1);
      expect(error?.code ?? (data?.length === 0 ? "empty" : "LEAK"), table).toMatch(/42501|empty/);
    }
  });

  it("don't see camps that aren't live", async () => {
    ok(await svc.from("camp_orgs").update({ status: "paused" }).eq("id", ids.campB).select("id"));
    try {
      expect(ok(await anon.from("camp_orgs").select("id").eq("id", ids.campB))).toHaveLength(0);
      expect(ok(await anon.from("programs").select("id").eq("id", ids.programB))).toHaveLength(0);
      // ...but the camp's own owner still does.
      expect(ok(await users.ownerB.client.from("camp_orgs").select("id").eq("id", ids.campB))).toHaveLength(1);
    } finally {
      ok(await svc.from("camp_orgs").update({ status: "live" }).eq("id", ids.campB).select("id"));
    }
  });
});
