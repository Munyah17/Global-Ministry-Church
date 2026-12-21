import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "gmc_admin";
const DAY = 60 * 60 * 24;

export type AdminRole = "editor" | "admin" | "super_admin";

const RANK: Record<AdminRole, number> = { editor: 1, admin: 2, super_admin: 3 };

function secret() {
  return process.env.ADMIN_SECRET || process.env.ADMIN_PASSCODE || "gmc-dev-secret";
}

export function adminPasscode() {
  return process.env.ADMIN_PASSCODE || "grace2026"; // dev default — set ADMIN_PASSCODE in production
}

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("hex");
}

export function makeToken(role: AdminRole = "admin"): string {
  const exp = String(Math.floor(Date.now() / 1000) + DAY * 7);
  const payload = `${exp}.${role}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token?: string): AdminRole | null {
  if (!token) return null;
  const [exp, role, sig] = token.split(".");
  if (!exp || !sig || !(role === "editor" || role === "admin" || role === "super_admin")) return null;
  const expected = sign(`${exp}.${role}`);
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  return Number(exp) > Date.now() / 1000 ? role : null;
}

export function roleAtLeast(role: AdminRole | null, min: AdminRole): boolean {
  return !!role && RANK[role] >= RANK[min];
}

/** Any valid admin session (editor or admin). */
export async function isAdmin(): Promise<boolean> {
  return (await adminRole()) !== null;
}

export async function adminRole(): Promise<AdminRole | null> {
  const store = await cookies();
  return verifyToken(store.get(COOKIE)?.value);
}

export async function setAdminCookie(role: AdminRole = "admin") {
  const store = await cookies();
  store.set(COOKIE, makeToken(role), {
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
