import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  ALL_PERMISSIONS,
  isStaffRole,
  roleBasePermissions,
  type AdminRole as RbacAdminRole,
  type Permission,
} from "@/lib/rbac";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

const COOKIE = "gmc_admin";
const DAY = 60 * 60 * 24;

export type AdminRole = RbacAdminRole;

export type AdminSession = { role: AdminRole; subject: string; permissions: Permission[] };

const RANK: Record<AdminRole, number> = {
  viewer: 0,
  editor: 1,
  media_manager: 1,
  events_coordinator: 1,
  communications_officer: 1,
  care_coordinator: 1,
  school_officer: 1,
  school_facilitator: 1,
  finance_officer: 1,
  department_leader: 1,
  auditor: 1,
  admin: 2,
  super_admin: 3,
};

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
  if (profile?.role && isStaffRole(profile.role)) return profile.role;
  return profile?.is_admin ? "admin" : null;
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
  if (!exp || !subject || !sig || !role || !isStaffRole(role)) {
    return null;
  }
  const expected = sign(`${exp}.${role}.${subject}`, key);
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return Number(exp) > Date.now() / 1000
    ? { role, subject, permissions: roleBasePermissions(role) }
    : null;
}

export function roleAtLeast(role: AdminRole | null, min: AdminRole): boolean {
  return !!role && RANK[role] >= RANK[min];
}

/** Any valid admin session (editor or admin). */
export async function isAdmin(): Promise<boolean> {
  return (await adminRole()) !== null;
}

type ProfileAccessRow = {
  role?: string | null;
  is_admin?: boolean | null;
  account_status?: string | null;
  access_expires_at?: string | null;
};

type ServiceClient = ReturnType<typeof createServiceSupabase>;

export async function profileAccess(sb: ServiceClient, userId: string): Promise<ProfileAccessRow | null> {
  const full = await sb
    .from("profiles")
    .select("role, is_admin, account_status, access_expires_at")
    .eq("id", userId)
    .maybeSingle();
  if (!full.error) return full.data as ProfileAccessRow | null;
  const missingColumn = full.error.code === "42703" || /account_status|access_expires_at|column/i.test(full.error.message);
  if (!missingColumn) return null;
  const fallback = await sb
    .from("profiles")
    .select("role, is_admin")
    .eq("id", userId)
    .maybeSingle();
  return fallback.error ? null : (fallback.data as ProfileAccessRow | null);
}

export async function permissionsForUser(sb: ServiceClient, role: AdminRole, userId: string): Promise<Permission[]> {
  const [roleRows, overrideRows] = await Promise.all([
    sb.from("access_role_permissions").select("permission").eq("role", role),
    sb.from("user_permission_overrides").select("permission, effect, expires_at").eq("user_id", userId),
  ]);

  const databaseBase = !roleRows.error && roleRows.data?.length
    ? roleRows.data.map((row) => row.permission as Permission)
    : roleBasePermissions(role);

  if (role === "super_admin") return [...ALL_PERMISSIONS];
  const valid = new Set<string>(ALL_PERMISSIONS);
  const effective = new Set<string>(databaseBase.filter((permission) => valid.has(permission)));
  if (!overrideRows.error) {
    const now = Date.now();
    const active = (overrideRows.data ?? []).filter((row) =>
      !row.expires_at || new Date(row.expires_at).getTime() > now
    );
    for (const row of active) {
      if (!valid.has(row.permission)) continue;
      if (row.effect === "grant") effective.add(row.permission);
      else effective.delete(row.permission);
    }
  }
  return [...effective] as Permission[];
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
    const [profile, userResult] = await Promise.all([
      profileAccess(sb, session.subject),
      sb.auth.admin.getUserById(session.subject),
    ]);
    const user = userResult.data.user;
    if (!user) return null;
    if (user.banned_until && new Date(user.banned_until).getTime() > Date.now()) return null;
    if ((profile?.account_status ?? "active") !== "active") return null;
    if (profile?.access_expires_at && new Date(profile.access_expires_at).getTime() <= Date.now()) return null;
    const role = adminRoleFromProfile(profile);
    if (!role) return null;
    const permissions = await permissionsForUser(sb, role, session.subject);
    return { ...session, role, permissions };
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
