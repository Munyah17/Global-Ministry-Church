"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CloseIcon, MenuIcon } from "./icons";

type NavItem = { label: string; href: string };

export type SiteHeaderConfig = {
  name: string;
  shortName: string;
  logoUrl: string;
  nav: NavItem[];
  grow: NavItem[];
  giveLabel: string;
};

export function SiteHeader({ config }: { config: SiteHeaderConfig }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : href.startsWith("/") && pathname.startsWith(href);

  const primaryNav = config.nav.slice(0, 4);
  const moreNav = [...config.nav.slice(4), ...config.grow];
  const brandSuffix = config.name.toLowerCase().startsWith(config.shortName.toLowerCase())
    ? config.name.slice(config.shortName.length).trim()
    : "";
  const mobileGiveLabel = /donate/i.test(config.giveLabel)
    ? config.giveLabel
    : `${config.giveLabel} / Donate`;

  return (
    <header className="sticky top-0 z-50 border-b border-navy-950/10 bg-cream/90 backdrop-blur-md">
      <div className="container-site flex h-16 items-center justify-between sm:h-20">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={config.logoUrl}
            alt={config.name}
            className="h-10 w-10 rounded-full object-cover ring-1 ring-navy-950/10 sm:h-12 sm:w-12"
          />
          <span className="hidden leading-tight lg:block">
            <span className="font-wordmark block whitespace-nowrap text-sm font-semibold tracking-wide text-navy-950 sm:text-lg">
              {config.shortName}
            </span>
            {brandSuffix && (
              <span className="text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold-600">
                {brandSuffix}
              </span>
            )}
          </span>
        </Link>

        <nav className="ml-auto hidden items-center gap-5 lg:flex" aria-label="Primary">
          {primaryNav.map((item) => (
            <Link
              key={`${item.href}-${item.label}`}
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
          {moreNav.length > 0 && (
            <div className="group relative">
              <button
                type="button"
                className={`relative flex items-center gap-1 py-2 text-sm font-semibold transition-colors ${
                  moreNav.some((i) => isActive(i.href))
                    ? "text-gold-700"
                    : "text-navy-800 hover:text-gold-700"
                }`}
              >
                More
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-3 w-3 transition-transform group-hover:rotate-180" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className="invisible absolute right-0 top-full w-52 pt-1 opacity-0 transition-all group-hover:visible group-hover:opacity-100">
                <div className="card space-y-1 p-2 shadow-lg">
                  {moreNav.map((item) => (
                    <Link
                      key={`${item.href}-${item.label}`}
                      href={item.href}
                      className={`block rounded-lg px-4 py-2.5 text-sm font-medium ${
                        isActive(item.href)
                          ? "bg-gold-100 text-navy-950"
                          : "text-navy-800 hover:bg-navy-50"
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
          <Link
            href="/donate"
            className="btn-primary !rounded-xl !px-6 !py-2.5"
          >
            {config.giveLabel}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4" aria-hidden="true">
              <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <Link href="/donate" className="btn-primary !px-5 !py-2.5 text-sm max-[420px]:hidden">
            {config.giveLabel}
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
            {config.nav.map((item) => (
              <Link
                key={`${item.href}-${item.label}`}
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
            {config.grow.length > 0 && (
              <div className="mt-2 border-t border-navy-950/10 pt-2">
                <p className="px-4 pb-1 text-[0.65rem] font-bold uppercase tracking-[0.25em] text-gold-600">
                  Grow
                </p>
                {config.grow.map((item) => (
                  <Link
                    key={`${item.href}-${item.label}`}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-xl px-4 py-3 text-base font-medium ${
                      isActive(item.href)
                        ? "bg-navy-950 text-white"
                        : "text-navy-800 hover:bg-navy-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
            <Link
              href="/donate"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-gold-500 px-4 py-3.5 text-center text-lg font-semibold text-navy-950"
            >
              {mobileGiveLabel}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
