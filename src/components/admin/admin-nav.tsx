"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { InboxIcon, LogoMark, PlusIcon } from "../icons";

const links = [
  { href: "/admin", label: "Posts" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/announcements", label: "Notices" },
  { href: "/admin/sermons", label: "Sermons" },
  { href: "/admin/giving", label: "Giving" },
  { href: "/admin/enquiries", label: "Enquiries" },
];

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="border-b border-navy-950/10 bg-navy-950 text-white">
      <div className="container-site flex h-14 items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="text-gold-400">
            <LogoMark className="h-7 w-7" />
          </span>
          <span className="text-sm font-bold tracking-wide">Admin</span>
        </div>
        <nav className="flex items-center gap-1 overflow-x-auto text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${
                pathname === l.href ? "bg-white/15 text-white" : "text-white/65 hover:text-white"
              }`}
            >
              {l.href === "/admin/enquiries" ? (
                <span className="inline-flex items-center gap-1.5">
                  <InboxIcon className="h-4 w-4" /> {l.label}
                </span>
              ) : (
                l.label
              )}
            </Link>
          ))}
          <Link href="/admin/posts/new" className="btn-primary ml-2 !px-4 !py-1.5 text-xs">
            <PlusIcon className="h-3.5 w-3.5" /> New Post
          </Link>
          <button
            type="button"
            onClick={logout}
            disabled={busy}
            className="ml-2 rounded-full px-3.5 py-1.5 text-white/65 transition-colors hover:text-white"
          >
            {busy ? "…" : "Log out"}
          </button>
        </nav>
      </div>
    </div>
  );
}
