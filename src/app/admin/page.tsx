import Link from "next/link";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole, roleAtLeast } from "@/lib/auth";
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

type Row = Record<string, string | number | boolean | null>;

async function rows<T extends Row>(
  table: string,
  cols: string,
  limit = 200,
  orderBy = "created_at",
  ascending = false,
  gte?: [column: string, value: string]
): Promise<T[]> {
  try {
    let q = createServiceSupabase()
      .from(table)
      .select(cols)
      .order(orderBy, { ascending })
      .limit(limit);
    if (gte) q = q.gte(gte[0], gte[1]);
    const { data, error } = await q;
    return error ? [] : ((data ?? []) as unknown as T[]);
  } catch {
    return [];
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/* ---------- charts (plain SVG/divs — no dependency) ---------- */

function DonutChart({ segments }: { segments: { label: string; value: number }[] }) {
  const colors = ["text-navy-950", "text-gold-500", "text-navy-400", "text-gold-300", "text-navy-200"];
  const total = segments.reduce((s, x) => s + x.value, 0);
  const R = 40;
  const C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 100 100" className="h-36 w-36 -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="15" className="text-navy-100" stroke="currentColor" />
        {total > 0 &&
          segments.map((s, i) => {
            const frac = s.value / total;
            const el = (
              <circle
                key={s.label}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                strokeWidth="15"
                stroke="currentColor"
                className={colors[i % colors.length]}
                strokeDasharray={`${Math.max(frac * C - 1.2, 0.1)} ${C}`}
                strokeDashoffset={-acc * C}
              />
            );
            acc += frac;
            return el;
          })}
      </svg>
      <ul className="space-y-2 text-sm">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2.5">
            <span className={`h-2.5 w-2.5 rounded-sm bg-current ${colors[i % colors.length]}`} />
            <span className="capitalize text-navy-800">{s.label}</span>
            <span className="font-semibold text-navy-950">
              ${s.value.toFixed(0)} · {total ? Math.round((s.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
        {total === 0 && <li className="text-navy-700/70">No received donations yet.</li>}
      </ul>
    </div>
  );
}

function BarChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex h-44 items-end gap-3">
      {data.map((d) => (
        <div key={d.label} className="flex h-full flex-1 flex-col justify-end gap-1.5">
          <p className="text-center text-[10px] font-semibold text-navy-700/75">
            {d.value > 0 ? `$${d.value.toFixed(0)}` : ""}
          </p>
          <div
            className={`w-full rounded-t-lg ${d.value > 0 ? "bg-gold-500" : "bg-navy-100"}`}
            style={{ height: `${Math.max((d.value / max) * 110, 3)}px` }}
          />
          <p className="text-center text-[10px] font-medium uppercase tracking-wider text-navy-700/60">
            {d.label}
          </p>
        </div>
      ))}
    </div>
  );
}

/* ---------- dashboard ---------- */

async function Stats({ role }: { role: AdminRole }) {
  const isAdmin = roleAtLeast(role, "admin");
  const today = new Date().toISOString().slice(0, 10);
  const posts = getPosts(true).length;

  type Donation = { donor_name: string; amount: number; method: string; status: string; created_at: string };
  type Prayer = { name: string; status: string; created_at: string };
  type App = { full_name: string; reference: string; status: string; created_at: string };
  type Profile = { full_name: string; created_at: string };
  type Ev = { title: string; event_date: string; location: string };
  type Dated = { title: string } & Row;

  const [
    members,
    eventsUpcoming,
    sermons,
    mediaCount,
    schoolStudents,
    donations,
    prayers,
    apps,
    profiles,
    nextEvents,
    devotions,
    powerHours,
  ] = await Promise.all([
    count("profiles"),
    count("events", ["event_date", today]),
    count("sermons"),
    count("media"),
    count("school_students"),
    rows<Donation>("donations", "donor_name,amount,method,status,created_at"),
    rows<Prayer>("prayer_requests", "name,status,created_at"),
    rows<App>("school_applications", "full_name,reference,status,created_at"),
    rows<Profile>("profiles", "full_name,created_at", 6),
    rows<Ev>("events", "title,event_date,location", 3, "event_date", true, ["event_date", today]),
    rows<Dated>("devotions", "title,devotion_date", 1, "devotion_date"),
    rows<Dated>("power_hours", "title,session_date", 1, "session_date"),
  ]);

  const received = donations.filter((d) => d.status === "received");
  const receivedTotal = received.reduce((s, d) => s + Number(d.amount), 0);
  const pendingDonations = donations.filter((d) => d.status === "pending").length;
  const newPrayers = prayers.filter((p) => p.status === "new").length;
  const openApps = apps.filter((a) => ["submitted", "reviewing"].includes(a.status)).length;
  const enquiries = getEnquiries();

  // Donations by method (donut)
  const byMethod = new Map<string, number>();
  for (const d of received) byMethod.set(d.method, (byMethod.get(d.method) ?? 0) + Number(d.amount));
  const methodSegments = [...byMethod.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  // Donations by month, last 6 months (bar chart)
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const dt = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return { key: `${dt.getFullYear()}-${dt.getMonth()}`, label: MONTHS[dt.getMonth()], value: 0 };
  });
  for (const d of received) {
    const dt = new Date(d.created_at);
    const m = months.find((x) => x.key === `${dt.getFullYear()}-${dt.getMonth()}`);
    if (m) m.value += Number(d.amount);
  }

  // Notifications — items needing action
  const notices = [
    isAdmin && newPrayers > 0 && { n: newPrayers, label: "new prayer request" + (newPrayers > 1 ? "s" : ""), href: "/admin/healing" },
    isAdmin && pendingDonations > 0 && { n: pendingDonations, label: "transfer" + (pendingDonations > 1 ? "s" : "") + " awaiting verification", href: "/admin/donations" },
    openApps > 0 && { n: openApps, label: "school application" + (openApps > 1 ? "s" : "") + " awaiting decision", href: "/admin/school/applications" },
    isAdmin && enquiries.length > 0 && { n: enquiries.length, label: "contact enquir" + (enquiries.length > 1 ? "ies" : "y"), href: "/admin/enquiries" },
    !imapConfigured() && { n: 0, label: "in-app mail not configured — set SMTP_*/IMAP_* env vars", href: "/admin/mail" },
  ].filter(Boolean) as { n: number; label: string; href: string }[];

  // Recent activity feed (admin)
  const activity = [
    ...donations.slice(0, 4).map((d) => ({
      title: `Donation — ${d.donor_name || "Anonymous"} · $${Number(d.amount).toFixed(2)} ${d.method}`,
      href: "/admin/donations",
      at: d.created_at,
    })),
    ...apps.slice(0, 3).map((a) => ({
      title: `School application — ${a.full_name} (${a.reference})`,
      href: "/admin/school/applications",
      at: a.created_at,
    })),
    ...prayers.slice(0, 3).map((p) => ({
      title: `Prayer request — ${p.name}`,
      href: "/admin/healing",
      at: p.created_at,
    })),
    ...profiles.slice(0, 3).map((p) => ({
      title: `New member — ${p.full_name || "Member"}`,
      href: "/admin/members",
      at: p.created_at,
    })),
    ...enquiries.slice(0, 3).map((e) => ({
      title: `Enquiry — ${e.name}: ${e.subject}`,
      href: "/admin/enquiries",
      at: e.receivedAt,
    })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 8);

  const stats = [
    { label: "Members", value: members, href: "/admin/members", min: "admin" as AdminRole },
    { label: "Received", value: `$${receivedTotal.toFixed(0)}`, href: "/admin/donations", min: "admin" as AdminRole },
    { label: "Needs action", value: String(newPrayers + pendingDonations + openApps), href: "#notifications", min: "editor" as AdminRole },
    { label: "Upcoming events", value: eventsUpcoming, href: "/admin/events", min: "editor" as AdminRole },
    { label: "Posts", value: String(posts), href: "/admin/posts", min: "editor" as AdminRole },
    { label: "Sermons", value: sermons, href: "/admin/sermons", min: "editor" as AdminRole },
    { label: "Media", value: mediaCount, href: "/admin/media", min: "editor" as AdminRole },
    { label: "Students", value: schoolStudents, href: "/admin/school", min: "editor" as AdminRole },
  ].filter((s) => (isAdmin ? true : s.min === "editor"));

  const cards: Card[] = [
    { href: "/admin/posts", label: "Posts", desc: "News & events articles", min: "editor", stat: String(posts) },
    { href: "/admin/events", label: "Events", desc: "Upcoming & dated events", min: "editor", stat: eventsUpcoming },
    { href: "/admin/programmes", label: "Programmes", desc: "Recurring services & schedule", min: "editor" },
    { href: "/admin/media", label: "Media", desc: "Images & videos", min: "editor", stat: mediaCount },
    { href: "/admin/sermons", label: "Sermons", desc: "Teachings in the portal", min: "editor", stat: sermons },
    { href: "/admin/announcements", label: "Notices", desc: "Member announcements", min: "editor" },
    { href: "/admin/leaders", label: "Leaders", desc: "Leadership profiles", min: "editor" },
    { href: "/admin/devotions", label: "Devotions", desc: "Daily devotion posts", min: "editor" },
    { href: "/admin/power-hours", label: "Power Hour", desc: "Monday sessions & media", min: "editor" },
    { href: "/admin/school", label: "School", desc: "GSOM — applications & students", min: "editor" },
    { href: "/admin/healing", label: "Healing", desc: "Prayer requests & points", min: "admin" },
    { href: "/admin/members", label: "Members", desc: "Accounts & roles", min: "admin", stat: members },
    { href: "/admin/giving", label: "Giving", desc: "Member giving records", min: "admin" },
    { href: "/admin/donations", label: "Donations", desc: "Gifts & checkouts", min: "admin", stat: `$${receivedTotal.toFixed(0)}` },
    { href: "/admin/payments", label: "Payments", desc: "Methods shown on /donate", min: "admin" },
    { href: "/admin/enquiries", label: "Enquiries", desc: "Contact-form messages", min: "admin", stat: String(enquiries.length) },
    { href: "/admin/mail", label: "Mail", desc: smtpConfigured() ? "In-app mailbox" : "Set SMTP/IMAP env vars", min: "admin" },
    { href: "/admin/settings", label: "Settings", desc: "Site configuration keys", min: "admin" },
  ];
  const visible = cards.filter((c) => (isAdmin ? true : c.min === "editor"));

  return (
    <>
      {/* Stat cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.slice(0, 4).map((s) => (
          <Link key={s.label} href={s.href} className="card p-5 transition-shadow hover:shadow-md">
            <p className="eyebrow">{s.label}</p>
            <p className="font-display mt-1.5 text-3xl font-bold text-navy-950">{s.value}</p>
          </Link>
        ))}
      </div>

      {/* Notifications + highlights */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div id="notifications" className="card scroll-mt-24 p-6">
          <h2 className="font-display text-lg font-bold text-navy-950">Notifications</h2>
          {notices.length === 0 ? (
            <p className="mt-3 text-sm text-navy-700/75">All clear — nothing needs attention.</p>
          ) : (
            <ul className="mt-3 divide-y divide-navy-100">
              {notices.map((n) => (
                <li key={n.label}>
                  <Link href={n.href} className="flex items-center gap-3 py-3 text-sm group">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${n.n > 0 ? "bg-gold-500 text-navy-950" : "bg-navy-100 text-navy-600"}`}>
                      {n.n > 0 ? n.n : "!"}
                    </span>
                    <span className="capitalize text-navy-800 group-hover:text-navy-950 group-hover:underline">
                      {n.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-navy-950">Highlights</h2>
          <ul className="mt-3 space-y-3 text-sm">
            <li className="rounded-xl bg-navy-50 p-4">
              <p className="eyebrow">Next event</p>
              {nextEvents[0] ? (
                <>
                  <p className="mt-1 font-semibold text-navy-950">{nextEvents[0].title}</p>
                  <p className="text-navy-700/75">
                    {nextEvents[0].event_date}
                    {nextEvents[0].location ? ` · ${nextEvents[0].location}` : ""}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-navy-700/75">No upcoming events scheduled.</p>
              )}
            </li>
            <li className="rounded-xl bg-navy-50 p-4">
              <p className="eyebrow">Latest devotion</p>
              <p className="mt-1 font-semibold text-navy-950">
                {devotions[0]?.title ?? "None published yet"}
              </p>
            </li>
            <li className="rounded-xl bg-navy-50 p-4">
              <p className="eyebrow">Latest Power Hour</p>
              <p className="mt-1 font-semibold text-navy-950">
                {powerHours[0]?.title ?? "None published yet"}
              </p>
            </li>
          </ul>
        </div>
      </div>

      {/* Charts + activity (admin) */}
      {isAdmin && (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-navy-950">Giving — last 6 months</h2>
            <div className="mt-4">
              <BarChart data={months.map((m) => ({ label: m.label, value: m.value }))} />
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-navy-950">Giving by method</h2>
            <div className="mt-4">
              <DonutChart segments={methodSegments} />
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="card mt-6 p-6">
          <h2 className="font-display text-lg font-bold text-navy-950">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-sm text-navy-700/75">No activity recorded yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-navy-100">
              {activity.map((a, i) => (
                <li key={i}>
                  <Link href={a.href} className="flex items-center justify-between gap-4 py-2.5 text-sm group">
                    <span className="truncate text-navy-800 group-hover:text-navy-950 group-hover:underline">
                      {a.title}
                    </span>
                    <span className="shrink-0 text-xs text-navy-700/60">{timeAgo(a.at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <h2 className="font-display mt-10 text-xl font-bold text-navy-950">Manage</h2>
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
  const visible = cards.filter((c) => (roleAtLeast(role, "admin") ? true : c.min === "editor"));
  return (
    <>
      <SupabaseNotice />
      <CardGrid cards={visible} />
    </>
  );
}
