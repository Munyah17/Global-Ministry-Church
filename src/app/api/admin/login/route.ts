import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { adminPasscode, setAdminCookie, type AdminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured, supabaseConfigured } from "@/lib/supabase";

export async function POST(req: Request) {
  let body: { passcode?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (body.passcode !== undefined) return passcodeLogin(body.passcode);
  if (body.email || body.password) return accountLogin(body.email ?? "", body.password ?? "");
  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}

/** The shared master passcode always grants the "admin" role — never super_admin.
 *  super_admin sessions are only issued to the protected super_admin portal account
 *  via email/password sign-in below, so passcode holders cannot manage staff,
 *  leadership profiles or role assignments. */
async function passcodeLogin(given: string) {
  const expected = adminPasscode();
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }
  await setAdminCookie("admin");
  return NextResponse.json({ ok: true, role: "admin" });
}

async function accountLogin(identifier: string, password: string) {
  if (!supabaseConfigured() || !serviceConfigured()) {
    return NextResponse.json(
      { error: "Account sign-in isn't configured. Use the admin passcode." },
      { status: 503 }
    );
  }

  const sb = createServiceSupabase();
  let email = identifier;
  if (!identifier.includes("@")) {
    const { data: byUsername } = await sb
      .from("profiles")
      .select("email")
      .ilike("username", identifier)
      .maybeSingle();
    if (!byUsername?.email) {
      return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
    }
    email = byUsername.email;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  const { data: profile } = await sb
    .from("profiles")
    .select("role, is_admin")
    .eq("id", data.user.id)
    .single();

  const role: AdminRole | null =
    profile?.role === "super_admin"
      ? "super_admin"
      : profile?.role === "admin" || profile?.is_admin
        ? "admin"
        : profile?.role === "editor"
          ? "editor"
          : null;

  if (!role) {
    return NextResponse.json(
      { error: "This account doesn't have staff access to the admin portal." },
      { status: 403 }
    );
  }

  await setAdminCookie(role);
  return NextResponse.json({ ok: true, role });
}
