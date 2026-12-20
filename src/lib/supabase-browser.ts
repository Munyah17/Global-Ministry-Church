import { createBrowserClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "";

export function supabaseConfigured() {
  return Boolean(url && anonKey);
}

export function createBrowserSupabase() {
  return createBrowserClient(url, anonKey);
}
