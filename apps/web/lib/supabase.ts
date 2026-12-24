import { createBrowserClient } from "@supabase/ssr";

/** Supabase client for client components. Uses the signed-in user's JWT, so RLS applies. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
