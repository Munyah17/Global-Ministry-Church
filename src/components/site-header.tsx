"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { site } from "@/lib/site";
import { CloseIcon, LogoMark, MenuIcon } from "./icons";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-navy-950/10 bg-cream/90 backdrop-blur-md">
      <div className="container-site flex h-16 items-center justify-between sm:h-20">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="text-gold-600">
            <LogoMark className="h-9 w-9 sm:h-10 sm:w-10" />
          </span>
          <span className="leading-tight">
            <span className="font-display block whitespace-nowrap text-sm font-bold text-navy-950 min-[420px]:text-base sm:text-lg">
              Global Ministry Church
            </span>
            <span className="hidden text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold-600 min-[420px]:block">
              Raising a people of faith
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {site.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`relative py-2 text-sm font-semibold transition-colors ${
                isActive(item.href)
                  ? "text-gold-700 after:absolute after:-bottom-0.5 after:left-0 after:h-0.5 after:w-full after:rounded-full after:bg-gold-500"
                  : "text-navy-800 hover:text-gold-700"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/donate"
            className="btn-primary !rounded-xl !px-5 !py-2.5"
          >
            Give
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <Link href="/donate" className="btn-primary !px-4 !py-2 text-xs max-[420px]:hidden">
            Give
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-navy-950 ring-1 ring-navy-950/15"
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-navy-950/10 bg-cream lg:hidden" aria-label="Mobile">
          <div className="container-site flex flex-col gap-1 py-4">
            {site.nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-4 py-3 text-base font-medium ${
                  isActive(item.href)
                    ? "bg-navy-950 text-white"
                    : "text-navy-800 hover:bg-navy-100"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/donate"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-gold-500 px-4 py-3 text-base font-semibold text-navy-950"
            >
              Give / Donate
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
