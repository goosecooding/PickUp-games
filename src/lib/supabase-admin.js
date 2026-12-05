import "server-only";
import { createClient } from "@supabase/supabase-js";

// Admin client: uses the service role key, which BYPASSES RLS.
// Only use it in server actions / route handlers, and only AFTER checking the admin cookie.
// `server-only` makes the build fail if a client component ever imports this file.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
  );
}

export const supabaseAdmin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
