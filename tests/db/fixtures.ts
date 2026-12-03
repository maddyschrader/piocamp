import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export type Client = SupabaseClient<Database>;

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = () => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

export function serviceClient(): Client {
  return createClient<Database>(url(), process.env.SUPABASE_SERVICE_ROLE_KEY!, opts);
}

export function anonClient(): Client {
  return createClient<Database>(url(), anonKey(), opts);
}

export const PASSWORD = `rls-test-${randomUUID()}`;

/** Creates a confirmed user and returns a client signed in as them. */
export async function userClient(
  svc: Client,
  email: string,
  portal: "family" | "camp",
  role?: Database["public"]["Enums"]["user_role"],
): Promise<{ id: string; client: Client }> {
  const { data, error } = await svc.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { portal },
  });
  if (error || !data.user) throw new Error(`createUser ${email}: ${error?.message}`);
  if (role) {
    const { error: e } = await svc.from("profiles").update({ role }).eq("id", data.user.id);
    if (e) throw new Error(e.message);
  }
  const client = anonClient();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInError) throw new Error(`signIn ${email}: ${signInError.message}`);
  return { id: data.user.id, client };
}

export function ok<T>(r: { data: T; error: { message: string } | null }, what = "query"): NonNullable<T> {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data as NonNullable<T>;
}
