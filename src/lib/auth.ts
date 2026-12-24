import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

const COOKIE = "gmc_admin";
const DAY = 60 * 60 * 24;

export type AdminRole = "editor" | "admin" | "super_admin";

export type AdminSession = { role: AdminRole; subject: string };

const RANK: Record<AdminRole, number> = { editor: 1, admin: 2, super_admin: 3 };

/**
 * Signing keys must never derive from the login credential. Production fails
 * closed without a distinct ADMIN_SECRET; the fixed fallback is for local dev only.
 */
function secret() {
  const configured = process.env.ADMIN_SECRET;
  if (configured && configured !== process.env.ADMIN_PASSCODE) return configured;
  return process.env.NODE_ENV === "production" ? null : "gmc-local-dev-secret";
}

export function adminPasscode(): string | null {
  if (process.env.ADMIN_PASSCODE) return process.env.ADMIN_PASSCODE;
  return process.env.NODE_ENV === "production" ? null : "grace2026";
}


function passcodeSubject() {
  const passcode = adminPasscode();
  if (!passcode) return "passcode-unconfigured";
  return `passcode-${crypto.createHash("sha256").update(passcode).digest("hex").slice(0, 24)}`;
}

function sign(payload: string, key: string) {
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

export function adminRoleFromProfile(profile: { role?: string | null; is_admin?: boolean | null } | null): AdminRole | null {
  return profile?.role === "super_admin"
    ? "super_admin"
    : profile?.role === "admin" || profile?.is_admin
      ? "admin"
      : profile?.role === "editor"
        ? "editor"
        : null;
}

export function makeToken(role: AdminRole = "admin", subject = "passcode"): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_SECRET must be configured and distinct from ADMIN_PASSCODE");
  const exp = String(Math.floor(Date.now() / 1000) + DAY * 7);
  const payload = `${exp}.${role}.${subject}`;
  return `${payload}.${sign(payload, key)}`;
}

export function verifyToken(token?: string): AdminSession | null {
  const key = secret();
  if (!token || !key) return null;
  const [exp, role, subject, sig] = token.split(".");
  if (
    !exp ||
    !subject ||
    !sig ||
    !(role === "editor" || role === "admin" || role === "super_admin")
  ) {
    return null;
  }
  const expected = sign(`${exp}.${role}.${subject}`, key);
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return Number(exp) > Date.now() / 1000 ? { role, subject } : null;
}

export function roleAtLeast(role: AdminRole | null, min: AdminRole): boolean {
  return !!role && RANK[role] >= RANK[min];
}

/** Any valid admin session (editor or admin). */
export async function isAdmin(): Promise<boolean> {
  return (await adminRole()) !== null;
}

export async function adminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const session = verifyToken(store.get(COOKIE)?.value);
  if (!session) return null;
  if (session.subject.startsWith("passcode-")) {
    return session.subject === passcodeSubject() ? session : null;
  }
  if (!serviceConfigured()) return null;

  try {
    const sb = createServiceSupabase();
    const [profileResult, userResult] = await Promise.all([
      sb.from("profiles").select("role, is_admin").eq("id", session.subject).maybeSingle(),
      sb.auth.admin.getUserById(session.subject),
    ]);
    const user = userResult.data.user;
    if (!user) return null;
    if (user.banned_until && new Date(user.banned_until).getTime() > Date.now()) return null;
    const role = adminRoleFromProfile(profileResult.data);
    return role ? { ...session, role } : null;
  } catch {
    return null;
  }
}

export async function adminRole(): Promise<AdminRole | null> {
  return (await adminSession())?.role ?? null;
}

export async function setAdminCookie(role: AdminRole = "admin", subject = passcodeSubject()) {
  const store = await cookies();
  store.set(COOKIE, makeToken(role, subject), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAY * 7,
  });
}

export async function clearAdminCookie() {
  const store = await cookies();
  store.delete(COOKIE);
}
