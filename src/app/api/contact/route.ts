import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { saveEnquiry } from "@/lib/enquiries";
import { consumeRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { sendMail, smtpConfigured } from "@/lib/mail";
import { site } from "@/lib/site";

export async function POST(req: Request) {
  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim();
  const phone = (body.phone ?? "").trim();
  const subject = (body.subject ?? "General enquiry").trim();
  const message = (body.message ?? "").trim();

  if (!name || !email || !message) {
    return NextResponse.json({ error: "Please fill in all required fields." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  const ip =
    req.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
    "unknown";
  const retryAfter = await consumeRateLimit(
    rateLimitKey("contact-enquiry", ip, email.toLowerCase()),
    5,
    10 * 60 * 1000
  );
  if (retryAfter) {
    return NextResponse.json(
      { error: "Too many messages. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  const to = process.env.CONTACT_EMAIL || site.email;
  let emailed = false;

  if (smtpConfigured()) {
    try {
      await sendMail({
        to,
        replyTo: email,
        subject: `Website enquiry: ${subject}`,
        text: `New message from ${site.name} website\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone || "—"}\nSubject: ${subject}\n\n${message}`,
        html: `
          <h2 style="margin:0 0 12px">New website enquiry</h2>
          <p><strong>Name:</strong> ${esc(name)}<br/>
          <strong>Email:</strong> ${esc(email)}<br/>
          <strong>Phone:</strong> ${esc(phone) || "—"}<br/>
          <strong>Subject:</strong> ${esc(subject)}</p>
          <p style="white-space:pre-wrap;border-top:1px solid #ddd;padding-top:12px">${esc(message)}</p>`,
      });
      emailed = true;
    } catch (err) {
      console.error("SMTP send failed:", err);
    }
  }

  const saved = await saveEnquiry({
    id: crypto.randomUUID(),
    name,
    email,
    phone,
    subject,
    message,
    receivedAt: new Date().toISOString(),
    emailed,
  });
  if (!saved) console.error("Enquiry could not be saved durably");

  if (!emailed && !saved) {
    return NextResponse.json(
      {
        error: smtpConfigured()
          ? "We couldn't send your message just now. Please try again or email us directly."
          : "Email delivery isn't configured yet. Please email us directly at " + to,
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true });
}

function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
