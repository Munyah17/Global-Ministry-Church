import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { adminPasscode, setAdminCookie } from "@/lib/auth";

export async function POST(req: Request) {
  let body: { passcode?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const given = body.passcode ?? "";
  const expected = adminPasscode();

  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);

  if (!ok) {
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }

  await setAdminCookie();
  return NextResponse.json({ ok: true });
}
