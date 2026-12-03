import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/types";

export type AdminClient = SupabaseClient<Database>;

export function isLocalSupabase(url: string): boolean {
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url);
}

/** Service-role client for seed scripts. Bypasses RLS: never use in the app. */
export function adminClient(): { client: AdminClient; url: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  }
  return {
    client: createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
    url,
  };
}

export function must<T>(result: { data: T; error: { message: string } | null }, what: string): NonNullable<T> {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  if (result.data === null || result.data === undefined) throw new Error(`${what}: no data returned`);
  return result.data as NonNullable<T>;
}
