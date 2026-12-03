import { describe, expect, it } from "vitest";
import { canAccessPortal, homePathForRole, portalForPath, safeNextPath } from "./roles";

describe("portalForPath", () => {
  it.each([
    ["/", null],
    ["/camps", null],
    ["/camps/login", null],
    ["/camps/some-camp", null],
    ["/login", null],
    ["/admin/login", null],
    ["/admin/signup", null],
    ["/admin", "admin"],
    ["/admin/camps", "admin"],
    ["/camp", "camp"],
    ["/camp/programs", "camp"],
    ["/family", "family"],
    ["/family/calendar", "family"],
    ["/familyfun", null],
  ] as const)("%s → %s", (path, portal) => {
    expect(portalForPath(path)).toBe(portal);
  });
});

describe("role access", () => {
  it("sends each role to its own home", () => {
    expect(homePathForRole("family_owner")).toBe("/family");
    expect(homePathForRole("family_member")).toBe("/family");
    expect(homePathForRole("camp_owner")).toBe("/camp");
    expect(homePathForRole("camp_staff")).toBe("/camp");
    expect(homePathForRole("admin")).toBe("/admin");
  });

  it("keeps families out of the camp and admin portals", () => {
    expect(canAccessPortal("family_owner", "family")).toBe(true);
    expect(canAccessPortal("family_owner", "camp")).toBe(false);
    expect(canAccessPortal("family_owner", "admin")).toBe(false);
  });

  it("keeps camp staff out of the family and admin portals", () => {
    expect(canAccessPortal("camp_manager", "camp")).toBe(true);
    expect(canAccessPortal("camp_owner", "family")).toBe(false);
    expect(canAccessPortal("camp_owner", "admin")).toBe(false);
  });

  it("lets admins into every portal", () => {
    expect(canAccessPortal("admin", "family")).toBe(true);
    expect(canAccessPortal("admin", "camp")).toBe(true);
    expect(canAccessPortal("admin", "admin")).toBe(true);
  });
});

describe("safeNextPath", () => {
  it("allows same-site paths", () => expect(safeNextPath("/family/calendar", "/")).toBe("/family/calendar"));
  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "", null, undefined])("rejects %s", (bad) =>
    expect(safeNextPath(bad, "/family")).toBe("/family"),
  );
});
