"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { roleBasePermissions, type Permission, type UserRole } from "@/lib/rbac";
import { CloseIcon, MenuIcon } from "./icons";

const links = [
  { href: "/portal", label: "Dashboard" },
  { href: "/portal/school", label: "School" },
  { href: "/portal/sermons", label: "Sermons" },
  { href: "/portal/giving", label: "Giving" },
  { href: "/portal/profile", label: "Profile" },
];

export type PortalRole = UserRole;

const adminAccess = (href: string) => `/portal/admin-access?next=${encodeURIComponent(href)}`;

const adminLinks: { href: string; label: string; permission: Permission }[] = [
  { href: "/admin", label: "Admin dashboard", permission: "system.dashboard.view" },
  { href: "/admin/posts", label: "Content management", permission: "posts.view" },
  { href: "/admin/school", label: "School admin", permission: "school.view" },
  { href: "/admin/site", label: "Website builder", permission: "site.view" },
  { href: "/admin/enquiries", label: "Enquiries", permission: "enquiries.view" },
  { href: "/admin/mail", label: "Mail", permission: "mail.view" },
  { href: "/admin/settings", label: "Settings", permission: "site.view" },
  { href: "/admin/users", label: "User management", permission: "users.view" },
  { href: "/admin/audit", label: "Audit log", permission: "users.audit.view" },
];

export function PortalNav({ name, role = "member", permissions }: { name: string; role?: PortalRole; permissions?: Permission[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function signOut() {
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST" });
    await createBrowserSupabase().auth.signOut();
    router.push("/portal/login");
    router.refresh();
  }

  const brand = (
    <div className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Talitha Cumi" className="h-8 w-8 rounded-full object-cover" />
      <span className="text-sm font-bold tracking-wide">Member Portal</span>
    </div>
  );

  const granted = new Set(permissions ?? roleBasePermissions(role));
  const visibleAdminLinks = adminLinks.filter((l) => role === "super_admin" || granted.has(l.permission));

  const navLinks = (onNavigate?: () => void) => {
    const renderLink = (l: { href: string; label: string }, key: string, href = l.href) => (
      <Link
        key={key}
        href={href}
        onClick={onNavigate}
        className={`block rounded-xl px-4 py-2.5 font-medium transition-colors ${
          pathname === l.href
            ? "bg-white/15 text-white"
            : "text-white/65 hover:bg-white/5 hover:text-white"
        }`}
      >
        {l.label}
      </Link>
    );

    return (
      <nav className="scrollbar-none flex-1 space-y-1 overflow-y-auto px-3 py-4 text-sm">
        {links.map((l) => renderLink(l, l.href))}
        {visibleAdminLinks.length > 0 && (
          <div className="pt-4">
            <p className="px-4 pb-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-300/80">
              Administration
            </p>
            {visibleAdminLinks.map((l) => renderLink(l, l.href, adminAccess(l.href)))}
          </div>
        )}
      </nav>
    );
  };

  const signOutBtn = (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className="block w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium text-white/65 transition-colors hover:bg-white/5 hover:text-white"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );

  return (
    <>
      {/* Desktop sidebar — sticky column beside content; never overlaps the footer */}
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 self-start flex-col border-r border-white/10 bg-navy-950 text-white sm:top-20 sm:h-[calc(100vh-5rem)] lg:flex">
        <div className="border-b border-white/10 px-5 py-4">{brand}</div>
        {navLinks()}
        <div className="border-t border-white/10 p-3">
          <p className="truncate px-4 pb-2 text-xs text-white/45">{name}</p>
          {signOutBtn}
        </div>
      </aside>

      {/* Mobile top bar — hamburger opens the drawer; stays under the header on scroll */}
      <div className="sticky top-16 z-40 flex items-center gap-3 border-b border-navy-950/10 bg-navy-950 px-4 py-2.5 text-white sm:top-20 lg:hidden">
        <button
          type="button"
          aria-label="Open portal menu"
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
              aria-label="Close portal menu"
              onClick={() => setOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-white/20"
            >
              <CloseIcon />
            </button>
          </div>
          {navLinks(() => setOpen(false))}
          <div className="border-t border-white/10 p-3">
            <p className="truncate px-4 pb-2 text-xs text-white/45">{name}</p>
            {signOutBtn}
          </div>
        </aside>
      </div>
    </>
  );
}
