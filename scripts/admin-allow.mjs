// Approve an email to create a PioCamp admin account.
// Usage: npm run admin:allow -- someone@example.com
// Uses the service role key from .env.local. Run it against production only from a trusted machine.
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Usage: npm run admin:allow -- someone@example.com");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { error } = await supabase.from("admin_allowlist").upsert({ email });
if (error) {
  console.error("Could not add email:", error.message);
  process.exit(1);
}
console.log(`${email} can now create an admin account at /admin/signup`);
