import Link from "next/link";
import { ComposeMailForm } from "@/components/admin/compose-mail-form";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { imapConfigured, listMailbox, mailboxAddress, smtpConfigured, type InboxMessage } from "@/lib/mail";

export default async function AdminMailPage({
  searchParams,
}: {
  searchParams: Promise<{ box?: string; f?: string; sent?: string }>;
}) {
  const { box, f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="mail.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Mail</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          In-app mailbox{mailboxAddress() ? ` — ${mailboxAddress()}` : ""}. Send via SMTP,
          receive via IMAP (cPanel mailbox credentials work for both).
        </p>
        <MailManager box={box === "sent" ? "sent" : "inbox"} filter={f ?? "all"} />
      </div>
    </AdminGuard>
  );
}

async function MailManager({ box, filter }: { box: string; filter: string }) {
  let messages: InboxMessage[] = [];
  let inboxError = "";
  if (imapConfigured()) {
    try {
      messages = await listMailbox(box === "sent" ? "Sent" : "INBOX", 40);
    } catch (err) {
      inboxError = err instanceof Error ? err.message : "Could not reach the IMAP server.";
    }
  }
  const shown = messages.filter((m) => (filter === "unread" ? !m.seen : true));

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <ComposeMailForm smtpEnabled={smtpConfigured()} />

      <div className="card overflow-x-auto">
        <div className="border-b border-navy-100 bg-navy-50/60 px-5 py-3.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-700">
            {box === "sent" ? "Sent" : "Inbox"}
          </p>
        </div>
        {box !== "sent" && (
          <div className="border-b border-navy-100 px-5 py-3">
            <FilterPills
              base="/admin/mail"
              current={filter}
              options={[["all", "All"], ["unread", "Unread"]]}
            />
          </div>
        )}
        {!imapConfigured() ? (
          <p className="px-5 py-10 text-center text-sm text-navy-700/70">
            Set <code>IMAP_HOST/PORT/USER/PASS</code> (or reuse SMTP_*) to read the mailbox here.
          </p>
        ) : inboxError ? (
          <p className="px-5 py-10 text-center text-sm text-red-700">
            IMAP error: {inboxError}
          </p>
        ) : shown.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-navy-700/70">
            {box === "sent" ? "Sent folder is empty." : filter === "unread" ? "No unread mail." : "Inbox is empty."}
          </p>
        ) : (
          <ul className="divide-y divide-navy-100">
            {shown.map((m) => (
              <li key={m.uid}>
                <Link
                  href={`/admin/mail/${m.uid}${box === "sent" ? "?box=sent" : ""}`}
                  className="flex items-baseline gap-3 px-5 py-3.5 transition-colors hover:bg-navy-50/60"
                >
                  <span className={`h-2 w-2 shrink-0 self-center rounded-full ${m.seen ? "bg-transparent" : "bg-gold-500"}`} />
                  <span className={`min-w-0 flex-1 truncate ${m.seen ? "font-normal text-navy-800" : "font-semibold text-navy-950"}`}>
                    {box === "sent" ? `To: ${m.to || "?"}` : m.from || "Unknown sender"}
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
