import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canAccessPortal, homePathForRole, loginPathForPortal, type Portal, type UserRole } from "./roles";

export type SessionProfile = {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
};

/** The signed-in user's profile, or null. Cached per request. */
export const getSessionProfile = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("id, email, full_name, role").eq("id", user.id).single();
  if (!data) return null;
  return { id: data.id, email: data.email, fullName: data.full_name, role: data.role };
});

/**
 * Server-side guard for portal layouts. Middleware already blocks these routes;
 * this is defense in depth so a page never renders for the wrong role.
 */
export async function requirePortal(portal: Portal): Promise<SessionProfile> {
  const profile = await getSessionProfile();
  if (!profile) redirect(loginPathForPortal[portal]);
  if (!canAccessPortal(profile.role, portal)) redirect(homePathForRole(profile.role));
  return profile;
}
