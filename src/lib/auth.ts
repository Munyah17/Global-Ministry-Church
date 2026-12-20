import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "gmc_admin";
const DAY = 60 * 60 * 24;

function secret() {
  return process.env.ADMIN_SECRET || process.env.ADMIN_PASSCODE || "gmc-dev-secret";
}

export function adminPasscode() {
  return process.env.ADMIN_PASSCODE || "grace2026"; // dev default — set ADMIN_PASSCODE in production
}

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("hex");
}

export function makeToken(): string {
  const exp = String(Math.floor(Date.now() / 1000) + DAY * 7);
  return `${exp}.${sign(exp)}`;
}

export function verifyToken(token?: string): boolean {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig) return false;
  const expected = sign(exp);
  if (sig.length !== expected.length) return false;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  } catch {
    return false;
  }
  return Number(exp) > Date.now() / 1000;
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(COOKIE)?.value);
}

export async function setAdminCookie() {
  const store = await cookies();
  store.set(COOKIE, makeToken(), {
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
