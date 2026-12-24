import Link from "next/link";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole, adminSession } from "@/lib/auth";
import { getEnquiries } from "@/lib/enquiries";
import { imapConfigured, smtpConfigured } from "@/lib/mail";
import { getPosts } from "@/lib/posts";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";
import type { AdminRole } from "@/lib/auth";
import { ROLE_LABELS, roleBasePermissions, type Permission } from "@/lib/rbac";
import {
  BankIcon,
  BellIcon,
  BibleIcon,
  BoltIcon,
  CalendarIcon,
  CapIcon,
  CardIcon,
  ClockIcon,
  DocIcon,
  GearIcon,
  GridIcon,
  HeartIcon,
  ImageIcon,
  InboxIcon,
  MailIcon,
  MicIcon,
  MobileIcon,
  ShieldIcon,
  StarIcon,
  UsersIcon,
} from "@/components/icons";

type Icon = (p: { className?: string }) => React.ReactNode;

type Card = {
  href: string;
  label: string;
  desc: string;
  permission: Permission;
  icon: Icon;
  stat?: string;
};

export default async function AdminDashboard() {
  const role = (await adminRole()) ?? "editor";
  const session = await adminSession();
  const permissions = session?.permissions ?? roleBasePermissions(role);
  return (
    <AdminGuard permission="system.dashboard.view">
      <AdminNav role={role} />
      <div className="container-site py-8 sm:py-10">
        {serviceConfigured() ? <Stats role={role} permissions={permissions} /> : <LocalStats role={role} permissions={permissions} />}
      </div>
    </AdminGuard>
  );
}

const NAVY_CHIP = "bg-navy-100 text-navy-600";
const GOLD_CHIP = "bg-gold-200/70 text-gold-700";

function CardGrid({ cards }: { cards: Card[] }) {
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Link
            key={c.href}
            href={c.href}
            className="card group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
          >
            <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300 opacity-0 transition-opacity group-hover:opacity-100" />
            <div className="flex items-start justify-between gap-3">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${NAVY_CHIP}`}>
                <Icon className="h-5 w-5" />
              </span>
              {c.stat && (
                <p className="font-display text-2xl font-bold text-gold-600">{c.stat}</p>
              )}
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-gold-600">
              {c.label}
            </p>
            <p className="mt-1 font-semibold text-navy-950">{c.desc}</p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-navy-500 opacity-0 transition-opacity group-hover:opacity-100">
              Open
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-3 w-3" aria-hidden="true">
                <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </Link>
        );
      })}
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
  const diff = new Date().getTime() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/* ---------- charts (plain SVG/divs — no dependency) ---------- */

const DONUT_COLORS = ["text-navy-700", "text-gold-500", "text-navy-400", "text-gold-300", "text-navy-200"];

function DonutChart({ segments }: { segments: { label: string; value: number }[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const R = 40;
  const C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-8">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="14" className="text-navy-100" stroke="currentColor" />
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
                  strokeWidth="14"
                  stroke="currentColor"
                  strokeLinecap="butt"
                  className={DONUT_COLORS[i % DONUT_COLORS.length]}
                  strokeDasharray={`${Math.max(frac * C - 1.2, 0.1)} ${C}`}
                  strokeDashoffset={-acc * C}
                />
              );
              acc += frac;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-display text-2xl font-bold text-navy-950">${total.toFixed(0)}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-navy-600">Received</p>
        </div>
      </div>
      <ul className="space-y-2.5 text-sm">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2.5">
            <span className={`h-3 w-3 rounded-md bg-current ${DONUT_COLORS[i % DONUT_COLORS.length]}`} />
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
  const peak = Math.max(...data.map((d) => d.value));
  return (
    <div>
      <div className="flex h-44 items-end gap-3">
        {data.map((d) => (
          <div key={d.label} className="group flex h-full flex-1 flex-col justify-end gap-1.5">
            <p className="text-center text-[10px] font-semibold text-navy-700/75">
              {d.value > 0 ? `$${d.value.toFixed(0)}` : ""}
            </p>
            <div
              className={`w-full rounded-t-lg transition-all group-hover:brightness-110 ${
                d.value > 0
                  ? d.value === peak
                    ? "bg-gradient-to-t from-gold-600 to-gold-400"
                    : "bg-gradient-to-t from-navy-700 to-navy-400"
                  : "bg-navy-100"
              }`}
              style={{ height: `${Math.max((d.value / max) * 110, 3)}px` }}
            />
            <p className="text-center text-[10px] font-medium uppercase tracking-wider text-navy-700/60">
              {d.label}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-navy-600">
        <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-gradient-to-t from-gold-600 to-gold-400 align-middle" />
        Peak month · navy bars show regular months
      </p>
    </div>
  );
}

/* ---------- dashboard ---------- */

function Hero({ role, permissions }: { role: AdminRole; permissions: Permission[] }) {
  const h = new Date().getHours();
  const greeting = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const date = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const can = (permission: Permission) => role === "super_admin" || permissions.includes(permission);
  const actions: { href: string; label: string; icon: Icon; permission: Permission }[] = [
    { href: "/admin/posts/new", label: "New post", icon: DocIcon, permission: "posts.create" as Permission },
    { href: "/admin/events#new", label: "New event", icon: CalendarIcon, permission: "events.create" as Permission },
    { href: "/admin/devotions#new", label: "New devotion", icon: BibleIcon, permission: "devotions.manage" as Permission },
    { href: "/admin/mail#compose", label: "Compose mail", icon: MailIcon, permission: "mail.send" as Permission },
  ].filter((action) => can(action.permission));
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-600 via-navy-800 to-navy-950 p-7 text-white sm:p-9">
      <div aria-hidden className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-gold-500/25 blur-3xl" />
      <div aria-hidden className="absolute -bottom-36 left-1/4 h-72 w-72 rounded-full bg-navy-400/25 blur-3xl" />
      <div aria-hidden className="absolute -bottom-16 -right-8 h-56 w-56 rounded-full bg-gold-400/10 blur-2xl" />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-gold-300">{date}</p>
        <h1 className="font-display mt-2 text-2xl font-bold sm:text-3xl">
          {greeting},{" "}
          <span className="bg-gradient-to-r from-gold-300 to-gold-500 bg-clip-text text-transparent">
            {ROLE_LABELS[role]}
          </span>
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/70">
          Here&apos;s what&apos;s happening across Talitha Cumi Global Ministries — content,
          members, giving and communication at a glance.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          {actions.map((a) => {
            const Icon = a.icon;
            return (
              <Link
                key={a.href}
                href={a.href}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-gold-500 hover:text-navy-950 hover:ring-gold-500"
              >
                <Icon className="h-3.5 w-3.5" />
                {a.label}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

async function Stats({ role, permissions }: { role: AdminRole; permissions: Permission[] }) {
  const can = (permission: Permission) => role === "super_admin" || permissions.includes(permission);
  const canSeeDonations = can("donations.view");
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
    can("members.view") ? count("profiles") : Promise.resolve("—"),
    can("events.view") ? count("events", ["event_date", today]) : Promise.resolve("—"),
    can("sermons.view") ? count("sermons") : Promise.resolve("—"),
    can("media.view") ? count("media") : Promise.resolve("—"),
    can("school.students.view") ? count("school_students") : Promise.resolve("—"),
    canSeeDonations ? rows<Donation>("donations", "donor_name,amount,method,status,created_at") : Promise.resolve([] as Donation[]),
    can("healing.view") ? rows<Prayer>("prayer_requests", "name,status,created_at") : Promise.resolve([] as Prayer[]),
    can("school.applications.view") ? rows<App>("school_applications", "full_name,reference,status,created_at") : Promise.resolve([] as App[]),
    can("members.view") ? rows<Profile>("profiles", "full_name,created_at", 6) : Promise.resolve([] as Profile[]),
    can("events.view") ? rows<Ev>("events", "title,event_date,location", 3, "event_date", true, ["event_date", today]) : Promise.resolve([] as Ev[]),
    can("devotions.view") ? rows<Dated>("devotions", "title,devotion_date", 1, "devotion_date") : Promise.resolve([] as Dated[]),
    can("power_hours.view") ? rows<Dated>("power_hours", "title,session_date", 1, "session_date") : Promise.resolve([] as Dated[]),
  ]);

  const received = donations.filter((d) => d.status === "received");
  const receivedTotal = received.reduce((s, d) => s + Number(d.amount), 0);
  const pendingDonations = donations.filter((d) => d.status === "pending").length;
  const newPrayers = prayers.filter((p) => p.status === "new").length;
  const openApps = apps.filter((a) => ["submitted", "reviewing"].includes(a.status)).length;
  const enquiries = can("enquiries.view") ? await getEnquiries() : [];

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
    can("healing.view") && newPrayers > 0 && { n: newPrayers, label: "new prayer request" + (newPrayers > 1 ? "s" : ""), href: "/admin/healing", icon: HeartIcon },
    canSeeDonations && pendingDonations > 0 && { n: pendingDonations, label: "transfer" + (pendingDonations > 1 ? "s" : "") + " awaiting verification", href: "/admin/donations", icon: CardIcon },
    can("school.applications.view") && openApps > 0 && { n: openApps, label: "school application" + (openApps > 1 ? "s" : "") + " awaiting decision", href: "/admin/school/applications", icon: CapIcon },
    can("enquiries.view") && enquiries.length > 0 && { n: enquiries.length, label: "contact enquir" + (enquiries.length > 1 ? "ies" : "y"), href: "/admin/enquiries", icon: InboxIcon },
    can("mail.view") && !imapConfigured() && { n: 0, label: "in-app mail not configured — set SMTP_*/IMAP_* env vars", href: "/admin/mail", icon: MailIcon },
  ].filter(Boolean) as { n: number; label: string; href: string; icon: Icon }[];

  // Recent activity feed (admin)
  const ACT_ICON: Record<string, Icon> = {
    donation: CardIcon,
    school: CapIcon,
    prayer: HeartIcon,
    member: UsersIcon,
    enquiry: InboxIcon,
  };
  const activity = [
    ...donations.slice(0, 4).map((d) => ({
      kind: "donation",
      title: `Donation — ${d.donor_name || "Anonymous"} · $${Number(d.amount).toFixed(2)} ${d.method}`,
      href: "/admin/donations",
      at: d.created_at,
    })),
    ...apps.slice(0, 3).map((a) => ({
      kind: "school",
      title: `School application — ${a.full_name} (${a.reference})`,
      href: "/admin/school/applications",
      at: a.created_at,
    })),
    ...prayers.slice(0, 3).map((p) => ({
      kind: "prayer",
      title: `Prayer request — ${p.name}`,
      href: "/admin/healing",
      at: p.created_at,
    })),
    ...profiles.slice(0, 3).map((p) => ({
      kind: "member",
      title: `New member — ${p.full_name || "Member"}`,
      href: "/admin/members",
      at: p.created_at,
    })),
    ...enquiries.slice(0, 3).map((e) => ({
      kind: "enquiry",
      title: `Enquiry — ${e.name}: ${e.subject}`,
      href: "/admin/enquiries",
      at: e.receivedAt,
    })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 8);

  const stats: { label: string; value: string; href: string; permission: Permission; icon: Icon; tone?: "gold" }[] = [
    { label: "Members", value: members, href: "/admin/members", permission: "members.view" as Permission, icon: UsersIcon },
    { label: "Received", value: `$${receivedTotal.toFixed(0)}`, href: "/admin/donations", permission: "donations.view" as Permission, icon: CardIcon, tone: "gold" as const },
    { label: "Needs action", value: String(newPrayers + pendingDonations + openApps), href: "#notifications", permission: "system.dashboard.view" as Permission, icon: BellIcon, tone: "gold" as const },
    { label: "Upcoming events", value: eventsUpcoming, href: "/admin/events", permission: "events.view" as Permission, icon: CalendarIcon },
    { label: "Posts", value: String(posts), href: "/admin/posts", permission: "posts.view" as Permission, icon: DocIcon },
    { label: "Sermons", value: sermons, href: "/admin/sermons", permission: "sermons.view" as Permission, icon: MicIcon },
    { label: "Media", value: mediaCount, href: "/admin/media", permission: "media.view" as Permission, icon: ImageIcon },
    { label: "Students", value: schoolStudents, href: "/admin/school", permission: "school.students.view" as Permission, icon: CapIcon },
  ].filter((s) => can(s.permission));

  const cards: Card[] = [
    { href: "/admin/hero", label: "Hero", desc: "Homepage banner slider", permission: "hero.view" as Permission, icon: ImageIcon },
    { href: "/admin/site", label: "Website", desc: "Identity, theme, navigation & pages", permission: "site.view" as Permission, icon: GearIcon },
    { href: "/admin/posts", label: "Posts", desc: "News & events articles", permission: "posts.view" as Permission, icon: DocIcon, stat: String(posts) },
    { href: "/admin/events", label: "Events", desc: "Upcoming & dated events", permission: "events.view" as Permission, icon: CalendarIcon, stat: eventsUpcoming },
    { href: "/admin/programmes", label: "Programmes", desc: "Recurring services & schedule", permission: "programmes.view" as Permission, icon: ClockIcon },
    { href: "/admin/media", label: "Media", desc: "Images & videos", permission: "media.view" as Permission, icon: ImageIcon, stat: mediaCount },
    { href: "/admin/sermons", label: "Sermons", desc: "Teachings in the portal", permission: "sermons.view" as Permission, icon: MicIcon, stat: sermons },
    { href: "/admin/announcements", label: "Notices", desc: "Member announcements", permission: "announcements.view" as Permission, icon: BellIcon },
    { href: "/admin/leaders", label: "Leaders", desc: "Leadership profiles", permission: "leaders.manage" as Permission, icon: StarIcon },
    { href: "/admin/devotions", label: "Devotions", desc: "Daily devotion posts", permission: "devotions.view" as Permission, icon: BibleIcon },
    { href: "/admin/power-hours", label: "Power Hour", desc: "Monday sessions & media", permission: "power_hours.view" as Permission, icon: BoltIcon },
    { href: "/admin/school", label: "School", desc: "GSOM — applications & students", permission: "school.view" as Permission, icon: CapIcon },
    { href: "/admin/healing", label: "Healing", desc: "Prayer requests & points", permission: "healing.view" as Permission, icon: HeartIcon },
    { href: "/admin/members", label: "Members", desc: "Accounts & roles", permission: "members.view" as Permission, icon: UsersIcon, stat: members },
    { href: "/admin/users", label: "Users", desc: "Accounts, roles & access control", permission: "users.view" as Permission, icon: ShieldIcon },
    { href: "/admin/audit", label: "Audit", desc: "Sensitive administration history", permission: "users.audit.view" as Permission, icon: DocIcon },
    { href: "/admin/giving", label: "Giving", desc: "Member giving records", permission: "giving.view" as Permission, icon: BankIcon },
    { href: "/admin/donations", label: "Donations", desc: "Gifts & checkouts", permission: "donations.view" as Permission, icon: CardIcon, stat: `$${receivedTotal.toFixed(0)}` },
    { href: "/admin/payments", label: "Payments", desc: "Methods shown on /donate", permission: "payments.view" as Permission, icon: MobileIcon },
    { href: "/admin/enquiries", label: "Enquiries", desc: "Contact-form messages", permission: "enquiries.view" as Permission, icon: InboxIcon, stat: String(enquiries.length) },
    { href: "/admin/mail", label: "Mail", desc: smtpConfigured() ? "In-app mailbox" : "Set SMTP/IMAP env vars", permission: "mail.view" as Permission, icon: MailIcon },
    { href: "/admin/settings", label: "Settings", desc: "Site configuration keys", permission: "site.view" as Permission, icon: GearIcon },
  ];
  const visible = cards.filter((c) => can(c.permission));

  const highlights = [
    {
      icon: CalendarIcon,
      label: "Next event",
      href: "/admin/events?f=upcoming",
      permission: "events.view" as Permission,
      title: nextEvents[0]?.title ?? "No upcoming events",
      sub: nextEvents[0]
        ? `${nextEvents[0].event_date}${nextEvents[0].location ? ` · ${nextEvents[0].location}` : ""}`
        : "Schedule one",
    },
    {
      icon: BibleIcon,
      label: "Latest devotion",
      href: "/admin/devotions",
      permission: "devotions.view" as Permission,
      title: devotions[0]?.title ?? "None published yet",
      sub: devotions[0] ? `for ${devotions[0].devotion_date}` : "Write the next one",
    },
    {
      icon: BoltIcon,
      label: "Latest Power Hour",
      href: "/admin/power-hours",
      permission: "power_hours.view" as Permission,
      title: powerHours[0]?.title ?? "None published yet",
      sub: powerHours[0] ? `session ${powerHours[0].session_date}` : "Post a session",
    },
  ].filter((highlight) => can(highlight.permission));

  return (
    <>
      <Hero role={role} permissions={permissions} />

      {/* Stat cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              href={s.href}
              className="card group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300 opacity-0 transition-opacity group-hover:opacity-100" />
              <div className="flex items-center justify-between">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.tone === "gold" ? GOLD_CHIP : NAVY_CHIP}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-4 w-4 text-navy-300 transition-all group-hover:translate-x-0.5 group-hover:text-gold-600" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <p className="font-display mt-4 text-3xl font-bold text-navy-950">{s.value}</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-[0.18em] text-navy-600">{s.label}</p>
            </Link>
          );
        })}
      </div>

      {/* Notifications + highlights */}
      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div id="notifications" className="card scroll-mt-24 p-6 lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${GOLD_CHIP}`}>
              <BellIcon className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg font-bold text-navy-950">Notifications</h2>
          </div>
          {notices.length === 0 ? (
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-green-50 px-4 py-3.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100 text-green-700">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <p className="text-sm font-medium text-green-800">All clear — nothing needs attention.</p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-navy-100">
              {notices.map((n) => {
                const Icon = n.icon;
                return (
                  <li key={n.label}>
                    <Link href={n.href} className="group flex items-center gap-3 py-3 text-sm">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${n.n > 0 ? GOLD_CHIP : NAVY_CHIP}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 capitalize text-navy-800 group-hover:text-navy-950 group-hover:underline">
                        {n.label}
                      </span>
                      {n.n > 0 && (
                        <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-gold-500 px-1.5 text-[11px] font-bold text-navy-950">
                          {n.n}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-3">
          {highlights.map((hgl) => {
            const Icon = hgl.icon;
            return (
              <Link
                key={hgl.label}
                href={hgl.href}
                className="card group flex flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${NAVY_CHIP}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-600">{hgl.label}</p>
                <p className="mt-1.5 line-clamp-2 font-semibold leading-snug text-navy-950">{hgl.title}</p>
                <p className="mt-1 text-xs text-navy-700/70">{hgl.sub}</p>
                <span className="mt-auto pt-3 text-xs font-semibold text-navy-500 opacity-0 transition-opacity group-hover:opacity-100">
                  Open →
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Charts + activity (admin) */}
      {canSeeDonations && (
        <div className="mt-6 grid gap-5 lg:grid-cols-5">
          <div className="card p-6 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-950">Giving — last 6 months</h2>
              <Link href="/admin/donations" className="text-xs font-semibold text-gold-600 hover:underline">
                View all →
              </Link>
            </div>
            <div className="mt-5">
              <BarChart data={months.map((m) => ({ label: m.label, value: m.value }))} />
            </div>
          </div>
          <div className="card p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-950">Giving by method</h2>
              <Link href="/admin/giving" className="text-xs font-semibold text-gold-600 hover:underline">
                Records →
              </Link>
            </div>
            <div className="mt-5">
              <DonutChart segments={methodSegments} />
            </div>
          </div>
        </div>
      )}

      {activity.length > 0 && (
        <div className="card mt-6 p-6">
          <h2 className="font-display text-lg font-bold text-navy-950">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-sm text-navy-700/75">No activity recorded yet.</p>
          ) : (
            <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
              {activity.map((a, i) => {
                const Icon = ACT_ICON[a.kind] ?? DocIcon;
                return (
                  <li key={i} className="border-b border-navy-100 last:border-0">
                    <Link href={a.href} className="group flex items-center gap-3 py-3 text-sm">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${a.kind === "donation" ? GOLD_CHIP : NAVY_CHIP}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-navy-800 group-hover:text-navy-950 group-hover:underline">
                        {a.title}
                      </span>
                      <span className="shrink-0 text-xs text-navy-700/60">{timeAgo(a.at)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="mt-10 flex items-center gap-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${NAVY_CHIP}`}>
          <GridIcon className="h-4 w-4" />
        </span>
        <h2 className="font-display text-xl font-bold text-navy-950">Manage</h2>
      </div>
      <CardGrid cards={visible} />
    </>
  );
}

async function LocalStats({ role, permissions }: { role: AdminRole; permissions: Permission[] }) {
  const can = (permission: Permission) => role === "super_admin" || permissions.includes(permission);
  const enquiries = can("enquiries.view") ? await getEnquiries() : [];
  const cards: Card[] = [
    { href: "/admin/posts", label: "Posts", desc: "News & events articles", permission: "posts.view" as Permission, icon: DocIcon, stat: String(getPosts(true).length) },
    { href: "/admin/enquiries", label: "Enquiries", desc: "Contact-form messages", permission: "enquiries.view" as Permission, icon: InboxIcon, stat: String(enquiries.length) },
    { href: "/admin/mail", label: "Mail", desc: smtpConfigured() ? "In-app mailbox" : "Set SMTP/IMAP env vars", permission: "mail.view" as Permission, icon: MailIcon },
  ];
  const visible = cards.filter((c) => can(c.permission));
  return (
    <>
      <Hero role={role} permissions={permissions} />
      <div className="mt-6">
        <SupabaseNotice />
      </div>
      <CardGrid cards={visible} />
    </>
  );
}
