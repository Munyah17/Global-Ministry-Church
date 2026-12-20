import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "";

export function supabaseConfigured() {
  return Boolean(url && anonKey);
}

/** Cookie-based client for server components, actions and route handlers. */
export async function createServerSupabase() {
  const store = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // called from a Server Component — session refresh handled by middleware
        }
      },
    },
  });
}

/**
 * Service-role client — bypasses RLS. SERVER ONLY (passcode admin routes).
 * Never import this into a client component.
 */
export function createServiceSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  return createClient(url, key, { auth: { persistSession: false } });
}

export function serviceConfigured() {
  return Boolean(url && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
