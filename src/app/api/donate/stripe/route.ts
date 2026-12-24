import { NextResponse } from "next/server";
import { site } from "@/lib/site";

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return NextResponse.json(
      {
        error:
          "Card donations aren't configured yet. Please use Paynow or bank transfer meanwhile.",
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const amount = Math.round(Number(body.amount) * 100);
  if (!Number.isFinite(amount) || amount < 100) {
    return NextResponse.json({ error: "Minimum donation is $1." }, { status: 400 });
  }

  const tuition = body.purpose === "tuition";
  const reference = String(body.reference ?? "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 120);
  const origin = new URL(req.url).origin;
  const params = new URLSearchParams({
    mode: "payment",
    success_url: tuition
      ? `${origin}/portal/school?status=success`
      : `${origin}/donate?status=success`,
    cancel_url: tuition
      ? `${origin}/portal/school?status=cancelled${reference ? `&reference=${encodeURIComponent(reference)}` : ""}`
      : `${origin}/donate?status=cancelled`,
    "line_items[0][price_data][currency]": (process.env.DONATE_CURRENCY ?? "usd").toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(amount),
    "line_items[0][price_data][product_data][name]": tuition
      ? `Tuition — ${site.school.name}`
      : `Donation to ${site.name}`,
    "line_items[0][quantity]": "1",
    "custom_text[submit][message]": tuition
      ? "Thank you — keep your confirmation for the school office."
      : "Thank you for sowing into the work of God.",
  });
  if (tuition && reference) {
    params.set("client_reference_id", reference);
    params.set("metadata[reference]", reference);
    params.set("payment_intent_data[metadata][reference]", reference);
  }

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    console.error("Stripe error:", err);
    return NextResponse.json(
      { error: "Couldn't create the checkout session. Please try another method." },
      { status: 502 }
    );
  }

  const session = await res.json();
  return NextResponse.json({ url: session.url });
}
