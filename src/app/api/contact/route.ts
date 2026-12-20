import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import crypto from "node:crypto";
import { saveEnquiry } from "@/lib/enquiries";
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

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  const to = process.env.CONTACT_EMAIL || site.email;
  let emailed = false;

  if (SMTP_HOST) {
    try {
      const transport = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT ?? 587),
        secure: Number(SMTP_PORT ?? 587) === 465,
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
      });
      await transport.sendMail({
        from: SMTP_FROM || `${site.name} <${SMTP_USER}>`,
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

  saveEnquiry({
    id: crypto.randomUUID(),
    name,
    email,
    phone,
    subject,
    message,
    receivedAt: new Date().toISOString(),
    emailed,
  });

  if (!emailed) {
    return NextResponse.json(
      {
        error: SMTP_HOST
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
