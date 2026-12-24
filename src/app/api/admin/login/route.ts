import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminPasscode, setAdminCookie, type AdminRole } from "@/lib/auth";
import { mustChangePassword } from "@/lib/password-change";
import {
  createServerSupabase,
  createServiceSupabase,
  serviceConfigured,
  supabaseConfigured,
} from "@/lib/supabase";

type AttemptBucket = { count: number; resetAt: number };

const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const PASSCODE_MAX_ATTEMPTS = 8;
const ACCOUNT_MAX_ATTEMPTS = 12;
const GLOBAL_IP_MAX_ATTEMPTS = 30;
const MAX_ATTEMPT_KEYS = 5000;
const loginAttempts = new Map<string, AttemptBucket>();

function clientIp(req: Request) {
  const vercelIp = req.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim();
  if (vercelIp) return vercelIp;
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

function loginKey(req: Request, kind: string, identifier = "") {
  return crypto
    .createHash("sha256")
    .update(`${kind}:${clientIp(req)}:${identifier.toLowerCase()}`)
    .digest("hex");
}

function consumeLoginAttempt(key: string, maxAttempts: number) {
  const now = Date.now();
  for (const [attemptKey, bucket] of loginAttempts) {
    if (bucket.resetAt <= now) loginAttempts.delete(attemptKey);
  }
  if (loginAttempts.size >= MAX_ATTEMPT_KEYS) {
    const oldest = loginAttempts.keys().next().value;
    if (oldest) loginAttempts.delete(oldest);
  }

  const bucket = loginAttempts.get(key);
  if (!bucket) {
    loginAttempts.set(key, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS });
    return 0;
  }
  if (bucket.count >= maxAttempts) {
    return Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  }
  bucket.count += 1;
  return 0;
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

  const ipRetryAfter = consumeLoginAttempt(loginKey(req, "ip"), GLOBAL_IP_MAX_ATTEMPTS);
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
  const retryAfter = consumeLoginAttempt(key, PASSCODE_MAX_ATTEMPTS);
  if (retryAfter) return tooManyAttempts(retryAfter);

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
  loginAttempts.delete(key);
  await setAdminCookie("admin");
  return NextResponse.json({ ok: true, role: "admin" });
}

async function accountLogin(identifier: string, password: string, key: string) {
  const retryAfter = consumeLoginAttempt(key, ACCOUNT_MAX_ATTEMPTS);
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

  const portal = await createServerSupabase();
  const { data, error } = await portal.auth.signInWithPassword({ email, password });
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

  if (mustChangePassword(data.user)) {
    return NextResponse.json(
      {
        error: "Set a new password before continuing.",
        code: "PASSWORD_CHANGE_REQUIRED",
      },
      { status: 428 }
    );
  }

  loginAttempts.delete(key);
  await setAdminCookie(role, data.user.id);
  return NextResponse.json({ ok: true, role });
}
