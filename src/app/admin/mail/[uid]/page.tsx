import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { getMessage, imapConfigured } from "@/lib/mail";

export default async function AdminMailMessagePage({
  params,
  searchParams,
}: {
  params: Promise<{ uid: string }>;
  searchParams: Promise<{ box?: string }>;
}) {
  const { uid } = await params;
  const { box } = await searchParams;
  const sent = box === "sent";
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="mail.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <Link href={`/admin/mail${sent ? "?box=sent" : ""}`} className="text-sm font-semibold text-gold-700 hover:underline">
          ← Back to {sent ? "sent" : "inbox"}
        </Link>
        <Message uid={Number(uid)} box={sent ? "Sent" : "INBOX"} />
      </div>
    </AdminGuard>
  );
}

async function Message({ uid, box }: { uid: number; box: string }) {
  if (!imapConfigured() || !Number.isFinite(uid)) {
    return <p className="mt-6 text-sm text-navy-700/80">IMAP is not configured.</p>;
  }
  let msg;
  try {
    msg = await getMessage(uid, box);
  } catch {
    msg = null;
  }
  if (!msg) notFound();

  return (
    <div className="card mt-6 p-7">
      <h1 className="font-display text-2xl font-bold text-navy-950">{msg.subject}</h1>
      <div className="mt-2 space-y-1 text-sm text-navy-700/80">
        <p><strong className="text-navy-900">From:</strong> {msg.from}</p>
        <p><strong className="text-navy-900">To:</strong> {msg.to}</p>
        <p><strong className="text-navy-900">Date:</strong> {msg.date ? formatDate(msg.date) : "—"}</p>
      </div>
      {msg.text ? (
        <pre className="mt-6 whitespace-pre-wrap border-t border-navy-100 pt-5 font-sans text-sm leading-relaxed text-navy-800">
          {msg.text}
        </pre>
      ) : msg.html ? (
        <div
          className="article-body mt-6 border-t border-navy-100 pt-5"
          dangerouslySetInnerHTML={{ __html: msg.html }}
        />
      ) : (
        <p className="mt-6 border-t border-navy-100 pt-5 text-sm text-navy-700/70">
          (No readable body.)
        </p>
      )}
      <a href={`mailto:${msg.from}?subject=Re: ${encodeURIComponent(msg.subject)}`} className="btn-outline mt-6 inline-flex">
        Reply externally
      </a>
    </div>
  );
}
