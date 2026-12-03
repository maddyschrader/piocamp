import type { Database } from "@/lib/supabase/types";

export type UserRole = Database["public"]["Enums"]["user_role"];
export type Portal = "family" | "camp" | "admin";

export const FAMILY_ROLES: readonly UserRole[] = ["family_owner", "family_member"];
export const CAMP_ROLES: readonly UserRole[] = ["camp_owner", "camp_manager", "camp_staff"];

export function portalForRole(role: UserRole): Portal {
  if (role === "admin") return "admin";
  if (CAMP_ROLES.includes(role)) return "camp";
  return "family";
}

/** Where a signed-in user lands. */
export function homePathForRole(role: UserRole): string {
  return { family: "/family", camp: "/camp", admin: "/admin" }[portalForRole(role)];
}

/** Sign-in page for each portal. */
export const loginPathForPortal: Record<Portal, string> = {
  family: "/login",
  camp: "/camps/login",
  admin: "/admin/login",
};

/** Which portal a protected path belongs to, or null if the path is public. */
export function portalForPath(pathname: string): Portal | null {
  const isUnder = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);
  if (pathname === "/admin/login" || pathname === "/admin/signup") return null;
  if (isUnder("/admin")) return "admin";
  if (isUnder("/camp")) return "camp"; // note: "/camps" (public directory) is a different segment
  if (isUnder("/family")) return "family";
  return null;
}

/** Admins may open every portal (support). Everyone else only their own. */
export function canAccessPortal(role: UserRole, portal: Portal): boolean {
  return role === "admin" || portalForRole(role) === portal;
}

/** Only allow same-site relative redirects, to avoid open redirects. */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
