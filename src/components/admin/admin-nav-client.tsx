"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { AdminRole } from "@/lib/auth";
import type { Permission } from "@/lib/rbac";
import {
  BankIcon,
  BellIcon,
  BibleIcon,
  BoltIcon,
  CalendarIcon,
  CapIcon,
  CardIcon,
  ClockIcon,
  CloseIcon,
  DocIcon,
  GearIcon,
  GridIcon,
  HeartIcon,
  ImageIcon,
  InboxIcon,
  MailIcon,
  MenuIcon,
  MicIcon,
  MobileIcon,
  ShieldIcon,
  StarIcon,
  UsersIcon,
} from "../icons";

type NavChild = { href: string; label: string; noActive?: boolean; permission?: Permission };
type NavEntry = {
  label: string;
  permission: Permission;
  icon: (p: { className?: string }) => React.ReactNode;
  href?: string;
  children?: NavChild[];
};

const links: NavEntry[] = [
  { label: "Dashboard", href: "/admin", permission: "system.dashboard.view", icon: GridIcon },
  {
    label: "Hero", permission: "hero.view", icon: ImageIcon,
    children: [
      { href: "/admin/hero", label: "All slides" },
      { href: "/admin/hero?f=published", label: "Published" },
      { href: "/admin/hero?f=hidden", label: "Hidden" },
      { href: "/admin/hero#new", label: "New slide" },
    ],
  },
  {
    label: "Website", permission: "site.view", icon: GearIcon,
    children: [
      { href: "/admin/site", label: "Site builder" },
      { href: "/admin/site#identity", label: "Identity & contact" },
      { href: "/admin/site#appearance", label: "Theme & logo" },
      { href: "/admin/site#navigation", label: "Navigation" },
      { href: "/admin/site#pages", label: "Page content" },
    ],
  },
  {
    label: "Posts", permission: "posts.view", icon: DocIcon,
    children: [
      { href: "/admin/posts", label: "All posts" },
      { href: "/admin/posts?f=published", label: "Published" },
      { href: "/admin/posts?f=draft", label: "Drafts" },
      { href: "/admin/posts/new", label: "New post" },
    ],
  },
  {
    label: "Events", permission: "events.view", icon: CalendarIcon,
    children: [
      { href: "/admin/events", label: "All events" },
      { href: "/admin/events?f=upcoming", label: "Upcoming" },
      { href: "/admin/events?f=past", label: "Past events" },
      { href: "/admin/events#new", label: "Create event" },
    ],
  },
  {
    label: "Programmes", permission: "programmes.view", icon: ClockIcon,
    children: [
      { href: "/admin/programmes", label: "All programmes" },
      { href: "/admin/programmes?f=published", label: "Published" },
      { href: "/admin/programmes?f=hidden", label: "Hidden" },
      { href: "/admin/programmes#new", label: "New programme" },
    ],
  },
  {
    label: "Media", permission: "media.view", icon: ImageIcon,
    children: [
      { href: "/admin/media", label: "Library" },
      { href: "/admin/media?kind=image", label: "Images" },
      { href: "/admin/media?kind=video", label: "Videos" },
      { href: "/admin/media#new", label: "Upload media" },
    ],
  },
  {
    label: "Sermons", permission: "sermons.view", icon: MicIcon,
    children: [
      { href: "/admin/sermons", label: "All sermons" },
      { href: "/admin/sermons?f=media", label: "With recording" },
      { href: "/admin/sermons?f=year", label: "This year" },
      { href: "/admin/sermons#new", label: "New sermon" },
    ],
  },
  {
    label: "Notices", permission: "announcements.view", icon: BellIcon,
    children: [
      { href: "/admin/announcements", label: "All notices" },
      { href: "/admin/announcements?f=week", label: "Last 7 days" },
      { href: "/admin/announcements?f=month", label: "Last 30 days" },
      { href: "/admin/announcements#new", label: "New notice" },
    ],
  },
  {
    label: "Leaders", permission: "leaders.manage", icon: StarIcon,
    children: [
      { href: "/admin/leaders", label: "Whole team" },
      { href: "/admin/leaders?f=published", label: "Published" },
      { href: "/admin/leaders?f=hidden", label: "Hidden" },
      { href: "/admin/leaders#new", label: "Add leader" },
    ],
  },
  {
    label: "Departments", permission: "leaders.manage", icon: GridIcon,
    children: [
      { href: "/admin/departments", label: "All departments" },
      { href: "/admin/departments?f=published", label: "Published" },
      { href: "/admin/departments?f=hidden", label: "Hidden" },
      { href: "/admin/departments#new", label: "New department" },
    ],
  },
  {
    label: "Devotions", permission: "devotions.view", icon: BibleIcon,
    children: [
      { href: "/admin/devotions", label: "All devotions" },
      { href: "/admin/devotions?f=published", label: "Published" },
      { href: "/admin/devotions?f=draft", label: "Drafts" },
      { href: "/admin/devotions#new", label: "New devotion" },
    ],
  },
  {
    label: "Power Hour", permission: "power_hours.view", icon: BoltIcon,
    children: [
      { href: "/admin/power-hours", label: "All sessions" },
      { href: "/admin/power-hours?f=audio", label: "With audio" },
      { href: "/admin/power-hours?f=video", label: "With video" },
      { href: "/admin/power-hours#new", label: "New session" },
    ],
  },
  {
    label: "School", permission: "school.view", icon: CapIcon,
    children: [
      { href: "/admin/school", label: "Overview" },
      { href: "/admin/school/applications", label: "Applications", permission: "school.applications.view" },
      { href: "/admin/school/students", label: "Students", permission: "school.students.view" },
      { href: "/admin/school/intakes", label: "Intakes & updates" },
      { href: "/admin/school/programmes", label: "Programmes" },
      { href: "/admin/school/schedule", label: "Class schedule" },
      { href: "/admin/school/assignments", label: "Assignments & exams" },
      { href: "/admin/school/materials", label: "Notes & books" },
    ],
  },
  {
    label: "Healing", permission: "healing.view", icon: HeartIcon,
    children: [
      { href: "/admin/healing#requests", label: "All requests" },
      { href: "/admin/healing?status=new#requests", label: "New requests" },
      { href: "/admin/healing?status=praying#requests", label: "Praying" },
      { href: "/admin/healing?status=answered#requests", label: "Answered" },
      { href: "/admin/healing#points", label: "Prayer points" },
    ],
  },
  {
    label: "Members", permission: "members.view", icon: UsersIcon,
    children: [
      { href: "/admin/members", label: "All members" },
      { href: "/admin/members?role=member", label: "Members" },
      { href: "/admin/members?role=editor", label: "Editors" },
      { href: "/admin/members?role=admin", label: "Admins" },
    ],
  },
  {
    label: "Users", permission: "users.view", icon: ShieldIcon,
    children: [
      { href: "/admin/users", label: "All users" },
      { href: "/admin/users?status=suspended", label: "Suspended" },
      { href: "/admin/users?kyc=pending", label: "KYC pending" },
      { href: "/admin/users#create-user", label: "Create user" },
      { href: "/admin/audit", label: "Audit log" },
    ],
  },
  {
    label: "Giving", permission: "giving.view", icon: BankIcon,
    children: [
      { href: "/admin/giving", label: "All records" },
      { href: "/admin/giving?f=month", label: "This month" },
      { href: "/admin/giving?method=cash", label: "Cash" },
      { href: "/admin/giving?method=bank", label: "Bank transfers" },
      { href: "/admin/giving#new", label: "Record gift" },
    ],
  },
  {
    label: "Donations", permission: "donations.view", icon: CardIcon,
    children: [
      { href: "/admin/donations", label: "All gifts" },
      { href: "/admin/donations?status=pending", label: "Pending verification" },
      { href: "/admin/donations?status=received", label: "Received" },
      { href: "/admin/donations?status=refunded", label: "Refunded" },
      { href: "/admin/donations#new", label: "Record donation" },
    ],
  },
  {
    label: "Payments", permission: "payments.view", icon: MobileIcon,
    children: [
      { href: "/admin/payments", label: "All methods" },
      { href: "/admin/payments?kind=bank", label: "Bank transfers" },
      { href: "/admin/payments?kind=mobile", label: "Mobile money" },
      { href: "/admin/payments#giving", label: "Bank & proof of payment" },
      { href: "/admin/payments#new", label: "New method" },
    ],
  },
  {
    label: "Enquiries", permission: "enquiries.view", icon: InboxIcon,
    children: [
      { href: "/admin/enquiries", label: "All enquiries" },
      { href: "/admin/enquiries?f=week", label: "Last 7 days" },
      { href: "/admin/enquiries?f=month", label: "Last 30 days" },
      { href: "/admin/mail#compose", label: "Reply via mail", noActive: true },
    ],
  },
  {
    label: "Mail", permission: "mail.view", icon: MailIcon,
    children: [
      { href: "/admin/mail", label: "Inbox" },
      { href: "/admin/mail?f=unread", label: "Unread" },
      { href: "/admin/mail?box=sent", label: "Sent" },
      { href: "/admin/mail#compose", label: "Compose" },
    ],
  },
  { label: "Settings", href: "/admin/settings", permission: "site.view", icon: GearIcon },
];

export function AdminNavClient({ role = "admin", permissions = [] }: { role?: AdminRole; permissions?: Permission[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const granted = new Set<Permission>(permissions);
  const can = (permission?: Permission) => !permission || role === "super_admin" || granted.has(permission);
  const visible = links.filter((l) => can(l.permission));

  const searchParams = useSearchParams();
  const pathOf = (href: string) => href.split(/[?#]/)[0];
  const matchesQuery = (href: string) => {
    const qs = href.split("#")[0].split("?")[1];
    if (!qs) return false;
    return [...new URLSearchParams(qs).entries()].every(([k, v]) => searchParams.get(k) === v);
  };

  // Best-matching child: query-matched exact links win outright; then plain
  // exact links; hash links only ever fill the fallback slot. noActive links
  // (cross-links like "Reply via mail") never affect the group's state.
  const activeChild = (e: NavEntry): NavChild | null => {
    if (!e.children) return null;
    for (const c of e.children) {
      if (!can(c.permission) || c.noActive || !c.href.includes("?")) continue;
      if (pathname === pathOf(c.href) && matchesQuery(c.href)) return c;
    }
    let fallback: NavChild | null = null;
    for (const c of e.children) {
      if (!can(c.permission) || c.noActive) continue;
      const p = pathOf(c.href);
      const exact = pathname === p;
      if (!exact && !pathname.startsWith(p + "/")) continue;
      if (exact && !c.href.includes("#") && !c.href.includes("?")) return c;
      fallback ??= c;
    }
    return fallback;
  };
  async function logout() {
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const brand = (
    <div className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Talitha Cumi" className="h-8 w-8 rounded-full object-cover" />
      <span className="text-sm font-bold tracking-wide">Admin</span>
      <span className="rounded-full bg-gold-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gold-300">
        {role}
      </span>
    </div>
  );

  const navLinks = (onNavigate?: () => void) => (
    <nav className="scrollbar-none flex-1 divide-y divide-white/10 overflow-y-auto px-3 py-3 text-sm">
      {visible.map((entry) => {
        const Icon = entry.icon;

        if (!entry.children) {
          const active = pathname === entry.href;
          return (
            <Link
              key={entry.label}
              href={entry.href!}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-4 py-3 font-medium transition-colors ${
                active
                  ? "bg-white/15 text-white"
                  : "text-white/65 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-gold-400" : "text-white/45"}`} />
              {entry.label}
            </Link>
          );
        }

        const current = activeChild(entry);
        const active = current !== null;
        const expanded = toggled[entry.label] ?? active;
        return (
          <div key={entry.label}>
            <button
              type="button"
              onClick={() => setToggled((t) => ({ ...t, [entry.label]: !expanded }))}
              aria-expanded={expanded}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left font-medium transition-colors ${
                active ? "text-white" : "text-white/65 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-gold-400" : "text-white/45"}`} />
              {entry.label}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                className={`ml-auto h-3 w-3 text-white/40 transition-transform ${expanded ? "rotate-180" : ""}`}
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {expanded && (
              <div className="mb-1 ml-[38px] border-l border-white/10">
                {entry.children.filter((c) => can(c.permission)).map((c) => {
                  const childActive = current === c;
                  return (
                    <Link
                      key={c.href}
                      href={c.href}
                      onClick={onNavigate}
                      className={`block py-2 pl-4 pr-3 text-[13px] font-medium transition-colors ${
                        childActive
                          ? "text-gold-400"
                          : "text-white/55 hover:text-white"
                      }`}
                    >
                      {c.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );

  const logoutBtn = (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="block w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium text-white/65 transition-colors hover:bg-white/5 hover:text-white"
    >
      {busy ? "Signing out…" : "Log out"}
    </button>
  );

  return (
    <>
      {/* Desktop sidebar — sticky column beside content; never overlaps the footer */}
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 self-start flex-col border-r border-white/10 bg-navy-950 text-white sm:top-20 sm:h-[calc(100vh-5rem)] lg:flex">
        <div className="border-b border-white/10 px-5 py-4">{brand}</div>
        {navLinks()}
        <div className="border-t border-white/10 p-3">{logoutBtn}</div>
      </aside>

      {/* Mobile top bar — hamburger opens the drawer; stays under the header on scroll */}
      <div className="sticky top-16 z-40 flex items-center gap-3 border-b border-navy-950/10 bg-navy-950 px-4 py-2.5 text-white sm:top-20 lg:hidden">
        <button
          type="button"
          aria-label="Open admin menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-white/20"
        >
          <MenuIcon />
        </button>
        {brand}
      </div>

      {/* Mobile drawer — slides over the content */}
      <div
        className={`fixed inset-0 z-[60] lg:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-navy-950/60 transition-opacity duration-300 ${
            open ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy-950 text-white shadow-2xl transition-transform duration-300 ease-out ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            {brand}
            <button
              type="button"
              aria-label="Close admin menu"
              onClick={() => setOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-white/20"
            >
              <CloseIcon />
            </button>
          </div>
          {navLinks(() => setOpen(false))}
          <div className="border-t border-white/10 p-3">{logoutBtn}</div>
        </aside>
      </div>
    </>
  );
}
