"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { LogoMark } from "./icons";

const links = [
  { href: "/portal", label: "Dashboard" },
  { href: "/portal/school", label: "School" },
  { href: "/portal/sermons", label: "Sermons" },
  { href: "/portal/giving", label: "Giving" },
  { href: "/portal/profile", label: "Profile" },
];

export function PortalNav({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await createBrowserSupabase().auth.signOut();
    router.push("/portal/login");
    router.refresh();
  }

  return (
    <div className="border-b border-navy-950/10 bg-navy-950 text-white">
      <div className="container-site flex min-h-14 flex-wrap items-center gap-x-6 gap-y-2 py-2">
        <div className="flex items-center gap-2.5">
          <span className="text-gold-400">
            <LogoMark className="h-7 w-7" />
          </span>
          <span className="text-sm font-bold tracking-wide">Member Portal</span>
        </div>
        <nav className="flex flex-1 items-center gap-1 overflow-x-auto text-sm">
          {links.map((l) => (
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
        <div className="flex items-center gap-3">
          <span className="hidden max-w-40 truncate text-sm text-white/60 sm:block">{name}</span>
          <button
            type="button"
            onClick={signOut}
            disabled={busy}
            className="rounded-full px-3.5 py-1.5 text-sm text-white/65 transition-colors hover:text-white"
          >
            {busy ? "…" : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );
}
