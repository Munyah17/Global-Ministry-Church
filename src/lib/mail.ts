import nodemailer from "nodemailer";
import { site } from "@/lib/site";

// In-app mail backed by standard mailbox protocols — works with cPanel
// (Exim SMTP + Dovecot IMAP share the same mailbox credentials), Gmail
// app passwords, etc. Sending never touches IMAP; reading never touches SMTP.

export function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
}

export function imapConfigured() {
  return Boolean(
    (process.env.IMAP_HOST || process.env.SMTP_HOST) &&
      (process.env.IMAP_USER || process.env.SMTP_USER) &&
      (process.env.IMAP_PASS || process.env.SMTP_PASS)
  );
}

export function mailboxAddress() {
  return process.env.IMAP_USER || process.env.SMTP_USER || "";
}

function smtpTransport() {
  const port = Number(process.env.SMTP_PORT ?? 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

export async function sendMail(opts: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}) {
  const from = process.env.SMTP_FROM || `${site.name} <${process.env.SMTP_USER}>`;
  const info = await smtpTransport().sendMail({ from, ...opts });
  await appendToSent(opts, from).catch(() => {}); // best-effort copy into Sent
  return info;
}

async function imapClient() {
  const { ImapFlow } = await import("imapflow");
  const port = Number(process.env.IMAP_PORT ?? 993);
  const client = new ImapFlow({
    host: process.env.IMAP_HOST || process.env.SMTP_HOST!,
    port,
    secure: port !== 143,
    auth: {
      user: process.env.IMAP_USER || process.env.SMTP_USER!,
      pass: process.env.IMAP_PASS || process.env.SMTP_PASS!,
    },
    logger: false,
  });
  await client.connect();
  return client;
}

export type InboxMessage = {
  uid: number;
  seq: number;
  from: string;
  to: string;
  subject: string;
  date: string;
  seen: boolean;
};

const SENT_CANDIDATES = ["Sent", "Sent Items", "INBOX.Sent", "Sent Messages"];

// Folder names vary by host — find the mailbox's actual Sent folder.
async function resolveBox(client: Awaited<ReturnType<typeof imapClient>>, box: string) {
  if (box === "INBOX") return "INBOX";
  try {
    const boxes = await client.list();
    const found = boxes.find((b) => /sent/i.test(b.path));
    if (found) return found.path;
  } catch {
    // fall through to candidates
  }
  return SENT_CANDIDATES[0];
}

export function listInbox(limit = 40): Promise<InboxMessage[]> {
  return listMailbox("INBOX", limit);
}

export async function listMailbox(box: string, limit = 40): Promise<InboxMessage[]> {
  const client = await imapClient();
  try {
    const lock = await client.getMailboxLock(await resolveBox(client, box));
    try {
      const total = client.mailbox && client.mailbox.exists ? client.mailbox.exists : 0;
      if (!total) return [];
      const range = `${Math.max(1, total - limit + 1)}:*`;
      const out: InboxMessage[] = [];
      for await (const msg of client.fetch(range, {
        envelope: true,
        flags: true,
        uid: true,
      })) {
        out.push({
          uid: msg.uid,
          seq: msg.seq,
          from:
            msg.envelope?.from?.map((a) => a.name || a.address || "").join(", ") ?? "",
          to:
            msg.envelope?.to?.map((a) => a.name || a.address || "").join(", ") ?? "",
          subject: msg.envelope?.subject ?? "(no subject)",
          date: msg.envelope?.date ? new Date(msg.envelope.date).toISOString() : "",
          seen: !!msg.flags?.has("\\Seen"),
        });
      }
      return out.reverse();
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

export type MailMessage = {
  uid: number;
  from: string;
  to: string;
  subject: string;
  date: string;
  text: string;
  html: string;
};

export async function getMessage(uid: number, box = "INBOX"): Promise<MailMessage | null> {
  const client = await imapClient();
  try {
    const lock = await client.getMailboxLock(await resolveBox(client, box));
    try {
      const exists = await client.fetchOne(uid, { uid: true });
      if (!exists) return null;
      const dl = await client.download(String(uid), undefined, { uid: true });
      if (!dl.content) return null;
      const { simpleParser } = await import("mailparser");
      const parsed = await simpleParser(dl.content);
      const addr = (a: unknown): string =>
        ((Array.isArray(a) ? a : a ? [a] : []) as {
          value?: { name?: string; address?: string }[];
        }[])
          .flatMap((x) => x.value ?? [])
          .map((x) => x.name || x.address || "")
          .join(", ");
      return {
        uid,
        from: addr(parsed.from),
        to: addr(parsed.to),
        subject: parsed.subject ?? "(no subject)",
        date: parsed.date ? parsed.date.toISOString() : "",
        text: parsed.text ?? "",
        html: typeof parsed.html === "string" ? parsed.html : "",
      };
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

// Store the sent copy in the mailbox's Sent folder so the message is also
// visible in Outlook/webmail. Folder name varies by host; try common ones.
async function appendToSent(
  opts: { to: string; subject: string; text: string; html?: string },
  from: string
) {
  if (!imapConfigured()) return;
  const client = await imapClient();
  try {
    const date = new Date();
    const raw = [
      `From: ${from}`,
      `To: ${opts.to}`,
      `Subject: ${opts.subject}`,
      `Date: ${date.toUTCString()}`,
      `MIME-Version: 1.0`,
      `Content-Type: text/plain; charset="utf-8"`,
      ``,
      opts.text,
    ].join("\r\n");
    for (const folder of SENT_CANDIDATES) {
      try {
        await client.append(folder, raw, ["\\Seen"], date);
        return;
      } catch {
        // try next folder name
      }
    }
  } finally {
    await client.logout().catch(() => {});
  }
}
