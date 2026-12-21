import Link from "next/link";
import { sendMailAction } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { imapConfigured, listInbox, mailboxAddress, smtpConfigured, type InboxMessage } from "@/lib/mail";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminMailPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string }>;
}) {
  await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard min="admin">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Mail</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          In-app mailbox{mailboxAddress() ? ` — ${mailboxAddress()}` : ""}. Send via SMTP,
          receive via IMAP (cPanel mailbox credentials work for both).
        </p>
        <MailManager />
      </div>
    </AdminGuard>
  );
}

async function MailManager() {
  let messages: InboxMessage[] = [];
  let inboxError = "";
  if (imapConfigured()) {
    try {
      messages = await listInbox(40);
    } catch (err) {
      inboxError = err instanceof Error ? err.message : "Could not reach the IMAP server.";
    }
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={sendMailAction} className="card h-fit space-y-4 p-6">
        <h2 className="font-display text-xl font-bold text-navy-950">Compose</h2>
        {!smtpConfigured() && (
          <p className="rounded-xl border border-gold-500/50 bg-gold-100/60 px-4 py-3 text-sm text-navy-800">
            Set <code>SMTP_HOST/PORT/USER/PASS</code> to send mail from this app.
          </p>
        )}
        <input name="to" type="email" required placeholder="To" className={inputCls} />
        <input name="subject" required placeholder="Subject" className={inputCls} />
        <textarea name="body" rows={8} required placeholder="Message…" className={inputCls} />
        <button type="submit" disabled={!smtpConfigured()} className="btn-primary w-full">
          Send
        </button>
      </form>

      <div className="card overflow-x-auto">
        <div className="border-b border-navy-100 bg-navy-50/60 px-5 py-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-700">Inbox</p>
        </div>
        {!imapConfigured() ? (
          <p className="px-5 py-10 text-center text-sm text-navy-700/70">
            Set <code>IMAP_HOST/PORT/USER/PASS</code> (or reuse SMTP_*) to read the mailbox here.
          </p>
        ) : inboxError ? (
          <p className="px-5 py-10 text-center text-sm text-red-700">
            IMAP error: {inboxError}
          </p>
        ) : messages.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-navy-700/70">Inbox is empty.</p>
        ) : (
          <ul className="divide-y divide-navy-100">
            {messages.map((m) => (
              <li key={m.uid}>
                <Link
                  href={`/admin/mail/${m.uid}`}
                  className="flex items-baseline gap-3 px-5 py-3.5 transition-colors hover:bg-navy-50/60"
                >
                  <span className={`h-2 w-2 shrink-0 self-center rounded-full ${m.seen ? "bg-transparent" : "bg-gold-500"}`} />
                  <span className={`min-w-0 flex-1 truncate ${m.seen ? "font-normal text-navy-800" : "font-semibold text-navy-950"}`}>
                    {m.from || "Unknown sender"}
                    <span className="ml-2 text-navy-700/70">{m.subject}</span>
                  </span>
                  <span className="shrink-0 text-xs text-navy-700/60">
                    {m.date ? formatDate(m.date) : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
