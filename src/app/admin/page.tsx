import Link from "next/link";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { getEnquiries } from "@/lib/enquiries";
import { imapConfigured, smtpConfigured } from "@/lib/mail";
import { getPosts } from "@/lib/posts";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";
import type { AdminRole } from "@/lib/auth";

type Card = {
  href: string;
  label: string;
  desc: string;
  min: AdminRole;
  stat?: string;
};

export default async function AdminDashboard() {
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard>
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Dashboard</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Manage site content, members, giving and communication.
        </p>
        {serviceConfigured() ? <Stats role={role} /> : <LocalStats role={role} />}
      </div>
    </AdminGuard>
  );
}

function CardGrid({ cards }: { cards: Card[] }) {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <Link key={c.href} href={c.href} className="card p-6 transition-shadow hover:shadow-md">
          <div className="flex items-baseline justify-between gap-3">
            <p className="eyebrow">{c.label}</p>
            {c.stat && <p className="font-display text-2xl font-bold text-gold-600">{c.stat}</p>}
          </div>
          <p className="mt-2 font-semibold text-navy-950">{c.desc}</p>
        </Link>
      ))}
    </div>
  );
}

async function count(table: string, gte?: [column: string, value: string]): Promise<string> {
  try {
    const sb = createServiceSupabase();
    let q = sb.from(table).select("*", { count: "exact", head: true });
    if (gte) q = q.gte(gte[0], gte[1]);
    const { count: n, error } = await q;
    return error || n === null ? "—" : String(n);
  } catch {
    return "—";
  }
}

async function Stats({ role }: { role: AdminRole }) {
  const today = new Date().toISOString().slice(0, 10);
  const [posts] = [getPosts(true).length];
  const [members, events, media, sermons, donationsSum] = await Promise.all([
    count("profiles"),
    count("events", ["event_date", today]),
    count("media"),
    count("sermons"),
    (async () => {
      try {
        const { data } = await createServiceSupabase()
          .from("donations")
          .select("amount")
          .eq("status", "received");
        const sum = (data ?? []).reduce((s, d) => s + Number(d.amount), 0);
        return data === null ? "—" : `$${sum.toFixed(0)}`;
      } catch {
        return "—";
      }
    })(),
  ]);

  const cards: Card[] = [
    { href: "/admin/posts", label: "Posts", desc: "News & events articles", min: "editor", stat: String(posts) },
    { href: "/admin/events", label: "Events", desc: "Upcoming & dated events", min: "editor", stat: events },
    { href: "/admin/programmes", label: "Programmes", desc: "Recurring services & schedule", min: "editor" },
    { href: "/admin/media", label: "Media", desc: "Images & videos", min: "editor", stat: media },
    { href: "/admin/sermons", label: "Sermons", desc: "Teachings in the portal", min: "editor", stat: sermons },
    { href: "/admin/announcements", label: "Notices", desc: "Member announcements", min: "editor" },
    { href: "/admin/leaders", label: "Leaders", desc: "Leadership profiles", min: "editor" },
    { href: "/admin/devotions", label: "Devotions", desc: "Daily devotion posts", min: "editor" },
    { href: "/admin/power-hours", label: "Power Hour", desc: "Monday sessions & media", min: "editor" },
    { href: "/admin/school", label: "School", desc: "GSOM — applications & students", min: "editor" },
    { href: "/admin/healing", label: "Healing", desc: "Prayer requests & points", min: "admin" },
    { href: "/admin/members", label: "Members", desc: "Accounts & roles", min: "admin", stat: members },
    { href: "/admin/giving", label: "Giving", desc: "Member giving records", min: "admin" },
    { href: "/admin/donations", label: "Donations", desc: "Gifts & checkouts", min: "admin", stat: donationsSum },
    { href: "/admin/payments", label: "Payments", desc: "Methods shown on /donate", min: "admin" },
    { href: "/admin/enquiries", label: "Enquiries", desc: "Contact-form messages", min: "admin", stat: String(getEnquiries().length) },
    { href: "/admin/mail", label: "Mail", desc: smtpConfigured() ? "In-app mailbox" : "Set SMTP/IMAP env vars", min: "admin" },
    { href: "/admin/settings", label: "Settings", desc: "Site configuration keys", min: "admin" },
  ];

  const visible = cards.filter((c) => (role === "admin" ? true : c.min === "editor"));
  return (
    <>
      {!imapConfigured() && (
        <p className="mt-5 rounded-xl border border-gold-500/50 bg-gold-100/60 px-4 py-3 text-sm text-navy-800">
          <strong>Mail:</strong> set <code>SMTP_*</code> and <code>IMAP_*</code> env vars
          (cPanel mailbox credentials work for both) to enable in-app email.
        </p>
      )}
      <CardGrid cards={visible} />
    </>
  );
}

function LocalStats({ role }: { role: AdminRole }) {
  const cards: Card[] = [
    { href: "/admin/posts", label: "Posts", desc: "News & events articles", min: "editor", stat: String(getPosts(true).length) },
    { href: "/admin/enquiries", label: "Enquiries", desc: "Contact-form messages", min: "admin", stat: String(getEnquiries().length) },
    { href: "/admin/mail", label: "Mail", desc: smtpConfigured() ? "In-app mailbox" : "Set SMTP/IMAP env vars", min: "admin" },
  ];
  const visible = cards.filter((c) => (role === "admin" ? true : c.min === "editor"));
  return (
    <>
      <SupabaseNotice />
      <CardGrid cards={visible} />
    </>
  );
}
