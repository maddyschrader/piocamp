"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { canAccessPortal, homePathForRole, safeNextPath, type Portal } from "./roles";
import { magicLinkSchema, portalSchema, signInSchema, signUpSchema, type AuthFormState } from "./schemas";

function fieldErrorsFrom(issues: { path: PropertyKey[]; message: string }[]): AuthFormState["fieldErrors"] {
  const out: NonNullable<AuthFormState["fieldErrors"]> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if ((key === "fullName" || key === "email" || key === "password") && !out[key]) out[key] = issue.message;
  }
  return out;
}

function callbackUrl(next: string) {
  return `${publicEnv.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;
}

async function landingFor(portalHint: Portal, next: string | null): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "/";
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile) return "/";
  const home = homePathForRole(profile.role);
  // Honor ?next= only if it's inside a portal this user may open.
  const target = safeNextPath(next, home);
  return canAccessPortal(profile.role, portalHint) || target === home ? target : home;
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const portal = portalSchema.parse(formData.get("portal"));
  const raw = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const values = { fullName: raw.fullName, email: raw.email };
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { portal, full_name: parsed.data.fullName },
      emailRedirectTo: callbackUrl("/"),
    },
  });

  if (error) {
    if (portal === "admin" && /not approved|database error/i.test(error.message)) {
      return { error: "This email isn't approved for a PioCamp admin account. Ask another admin to add it.", values };
    }
    if (/already registered|already exists/i.test(error.message)) {
      return { error: "There's already an account with that email. Try signing in instead.", values };
    }
    return { error: "We couldn't create your account. Please try again.", values };
  }

  if (!data.session) {
    // Email confirmation is on (production): the user finishes from the link in their inbox.
    return { message: `Almost done! We sent a confirmation link to ${parsed.data.email}.` };
  }

  redirect(await landingFor(portal, null));
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const portal = portalSchema.parse(formData.get("portal"));
  const next = formData.get("next") ? String(formData.get("next")) : null;
  const raw = { email: String(formData.get("email") ?? ""), password: String(formData.get("password") ?? "") };
  const values = { email: raw.email };
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "That email and password don't match our records.", values };

  redirect(await landingFor(portal, next));
}

export async function sendMagicLink(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const next = formData.get("next") ? String(formData.get("next")) : "/";
  const raw = { email: String(formData.get("email") ?? "") };
  const parsed = magicLinkSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values: raw };

  const supabase = await createClient();
  // shouldCreateUser: false — accounts are created through sign-up, which assigns the role.
  await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: callbackUrl(safeNextPath(next, "/")) },
  });
  // Same message whether or not the account exists, so this can't be used to discover accounts.
  return { message: `If there's an account for ${parsed.data.email}, a sign-in link is on its way.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
