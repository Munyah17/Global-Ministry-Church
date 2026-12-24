import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminPasscode, adminRoleFromProfile, setAdminCookie } from "@/lib/auth";
import { mustChangePassword } from "@/lib/password-change";
import { clearRateLimit, consumeRateLimit, rateLimitKey } from "@/lib/rate-limit";
import {
  createServerSupabase,
  createServiceSupabase,
  serviceConfigured,
  supabaseConfigured,
} from "@/lib/supabase";

const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const PASSCODE_MAX_ATTEMPTS = 8;
const ACCOUNT_MAX_ATTEMPTS = 12;
const GLOBAL_IP_MAX_ATTEMPTS = 30;
function clientIp(req: Request) {
  const vercelIp = req.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim();
  if (vercelIp) return vercelIp;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

function loginKey(req: Request, kind: string, identifier = "") {
  return rateLimitKey(kind, clientIp(req), identifier.toLowerCase());
}

function tooManyAttempts(retryAfter: number) {
  return NextResponse.json(
    { error: "Too many sign-in attempts. Please try again later." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  );
}

export async function POST(req: Request) {
  let body: { passcode?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const ipRetryAfter = await consumeRateLimit(loginKey(req, "ip"), GLOBAL_IP_MAX_ATTEMPTS, ATTEMPT_WINDOW_MS);
  if (ipRetryAfter) return tooManyAttempts(ipRetryAfter);

  if (body.passcode !== undefined) {
    return passcodeLogin(body.passcode, loginKey(req, "passcode"));
  }
  if (body.email || body.password) {
    return accountLogin(
      body.email ?? "",
      body.password ?? "",
      loginKey(req, "account", body.email ?? "")
    );
  }
  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}

/** The shared master passcode always grants the "admin" role — never super_admin.
 *  super_admin sessions are only issued to the protected super_admin portal account
 *  via email/password sign-in below, so passcode holders cannot manage staff,
 *  leadership profiles or role assignments. */
async function passcodeLogin(given: string, key: string) {
  const globalKey = rateLimitKey("admin-passcode-global");
  const [retryAfter, globalRetryAfter] = await Promise.all([
    consumeRateLimit(key, PASSCODE_MAX_ATTEMPTS, ATTEMPT_WINDOW_MS),
    consumeRateLimit(globalKey, 30, ATTEMPT_WINDOW_MS),
  ]);
  if (retryAfter || globalRetryAfter) return tooManyAttempts(Math.max(retryAfter, globalRetryAfter));

  const expected = adminPasscode();
  if (!expected) {
    return NextResponse.json(
      { error: "Admin passcode sign-in isn't configured." },
      { status: 503 }
    );
  }
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }
  await Promise.all([clearRateLimit(key), clearRateLimit(globalKey)]);
  await setAdminCookie("admin");
  return NextResponse.json({ ok: true, role: "admin" });
}

async function accountLogin(identifier: string, password: string, key: string) {
  const retryAfter = await consumeRateLimit(key, ACCOUNT_MAX_ATTEMPTS, ATTEMPT_WINDOW_MS);
  if (retryAfter) return tooManyAttempts(retryAfter);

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

  const identityKey = rateLimitKey("admin-account", email.toLowerCase());
  const identityRetryAfter = await consumeRateLimit(identityKey, 15, ATTEMPT_WINDOW_MS);
  if (identityRetryAfter) return tooManyAttempts(identityRetryAfter);

  const portal = await createServerSupabase();
  const { data, error } = await portal.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  let profile: { role?: string | null; is_admin?: boolean | null; account_status?: string | null; access_expires_at?: string | null } | null;
  ({ data: profile } = await sb
    .from("profiles")
    .select("role, is_admin, account_status, access_expires_at")
    .eq("id", data.user.id)
    .single());
  if (!profile) {
    const fallback = await sb
      .from("profiles")
      .select("role, is_admin")
      .eq("id", data.user.id)
      .single();
    profile = fallback.data;
  }

  if ((profile?.account_status ?? "active") !== "active") {
    return NextResponse.json({ error: "This account is not active. Contact a super admin." }, { status: 403 });
  }
  if (profile?.access_expires_at && new Date(profile.access_expires_at).getTime() <= Date.now()) {
    return NextResponse.json({ error: "This account's access has expired. Contact a super admin." }, { status: 403 });
  }

  const role = adminRoleFromProfile(profile);

  if (!role) {
    return NextResponse.json(
      { error: "This account doesn't have staff access to the admin portal." },
      { status: 403 }
    );
  }

  if (mustChangePassword(data.user)) {
    return NextResponse.json(
      {
        error: "Set a new password before continuing.",
        code: "PASSWORD_CHANGE_REQUIRED",
      },
      { status: 428 }
    );
  }

  await Promise.all([clearRateLimit(key), clearRateLimit(identityKey)]);
  await setAdminCookie(role, data.user.id);
  return NextResponse.json({ ok: true, role });
}
