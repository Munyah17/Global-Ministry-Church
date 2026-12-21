"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminRole } from "@/lib/auth";
import { LogoMark } from "../icons";

type NavLink = { href: string; label: string; min: AdminRole };

const links: NavLink[] = [
  { href: "/admin", label: "Dashboard", min: "editor" },
  { href: "/admin/posts", label: "Posts", min: "editor" },
  { href: "/admin/events", label: "Events", min: "editor" },
  { href: "/admin/programmes", label: "Programmes", min: "editor" },
  { href: "/admin/media", label: "Media", min: "editor" },
  { href: "/admin/sermons", label: "Sermons", min: "editor" },
  { href: "/admin/announcements", label: "Notices", min: "editor" },
  { href: "/admin/leaders", label: "Leaders", min: "editor" },
  { href: "/admin/devotions", label: "Devotions", min: "editor" },
  { href: "/admin/power-hours", label: "Power Hour", min: "editor" },
  { href: "/admin/school", label: "School", min: "editor" },
  { href: "/admin/healing", label: "Healing", min: "admin" },
  { href: "/admin/members", label: "Members", min: "admin" },
  { href: "/admin/giving", label: "Giving", min: "admin" },
  { href: "/admin/donations", label: "Donations", min: "admin" },
  { href: "/admin/payments", label: "Payments", min: "admin" },
  { href: "/admin/enquiries", label: "Enquiries", min: "admin" },
  { href: "/admin/mail", label: "Mail", min: "admin" },
  { href: "/admin/settings", label: "Settings", min: "admin" },
];

const RANK: Record<AdminRole, number> = { editor: 1, admin: 2 };

export function AdminNav({ role = "admin" }: { role?: AdminRole }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const visible = links.filter((l) => RANK[role] >= RANK[l.min]);

  async function logout() {
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="border-b border-navy-950/10 bg-navy-950 text-white">
      <div className="container-site flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 py-2">
        <div className="flex items-center gap-2.5">
          <span className="text-gold-400">
            <LogoMark className="h-7 w-7" />
          </span>
          <span className="text-sm font-bold tracking-wide">Admin</span>
          <span className="rounded-full bg-gold-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gold-300">
            {role}
          </span>
        </div>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto text-sm">
          {visible.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                pathname === l.href ? "bg-white/15 text-white" : "text-white/65 hover:text-white"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          onClick={logout}
          disabled={busy}
          className="rounded-full px-3.5 py-1.5 text-sm text-white/65 transition-colors hover:text-white"
        >
          {busy ? "…" : "Log out"}
        </button>
      </div>
    </div>
  );
}
