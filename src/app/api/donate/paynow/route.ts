import { NextResponse } from "next/server";
import crypto from "node:crypto";

// Paynow (paynow.co.zw) "initiate transaction" flow:
// POST fields to /interface/initiatetransaction, receive a browserurl to redirect to.
export async function POST(req: Request) {
  const id = process.env.PAYNOW_INTEGRATION_ID;
  const key = process.env.PAYNOW_INTEGRATION_KEY;
  if (!id || !key) {
    return NextResponse.json(
      {
        error:
          "Paynow donations aren't configured yet. Please use card or bank transfer meanwhile.",
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Please enter a valid amount." }, { status: 400 });
  }

  const tuition = body.purpose === "tuition";
  const suppliedReference = String(body.reference ?? "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 120);
  const reference = tuition && suppliedReference ? suppliedReference : `GMC-${Date.now()}`;
  const origin = new URL(req.url).origin;
  const fields: [string, string][] = [
    ["id", id],
    ["reference", reference],
    ["amount", amount.toFixed(2)],
    ["additionalinfo", tuition ? "GSOM Tuition" : "Donation / Offering"],
    [
      "returnurl",
      process.env.PAYNOW_RETURN_URL ??
        `${origin}${tuition ? "/portal/school" : "/donate"}?checkout=complete`,
    ],
    ["resulturl", process.env.PAYNOW_RESULT_URL ?? `${origin}/api/donate/paynow`],
    ["status", "Message"],
  ];

  const hashInput = fields.map(([, v]) => v).join("") + key;
  const hash = crypto.createHash("sha512").update(hashInput).digest("hex").toUpperCase();
  fields.push(["hash", hash]);

  const res = await fetch("https://www.paynow.co.zw/interface/initiatetransaction", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields).toString(),
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: "Couldn't reach Paynow. Please try again or use another method." },
      { status: 502 }
    );
  }

  const parsed = new URLSearchParams(await res.text());
  const status = (parsed.get("status") ?? "").toLowerCase();
  const browserurl = parsed.get("browserurl");

  if (status !== "ok" || !browserurl) {
    return NextResponse.json(
      { error: parsed.get("error") ?? "Paynow could not start the payment." },
      { status: 502 }
    );
  }

  return NextResponse.json({ url: browserurl });
}
