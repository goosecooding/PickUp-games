import { createClient } from "@supabase/supabase-js";

// Public client: uses the anon key, so it is safe in the browser.
// What it can do is limited by the RLS policies in Supabase.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
  );
}

export const supabase = createClient(url, anonKey, {
  // Players don't log in, so there is no auth session to store.
  auth: { persistSession: false },
});
