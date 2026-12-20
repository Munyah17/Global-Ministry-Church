import Link from "next/link";
import { site } from "@/lib/site";
import { LogoMark, MailIcon, MapPinIcon, PhoneIcon } from "./icons";
import { SocialLinks } from "./social-links";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-navy-950 text-white">
      <div className="container-site grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-3">
            <span className="text-gold-400">
              <LogoMark className="h-9 w-9" />
            </span>
            <span className="leading-tight">
              <span className="font-display block text-lg font-bold">Global Ministry</span>
              <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.3em] text-gold-400">
                Church
              </span>
            </span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-white/70">{site.description}</p>
          <SocialLinks className="mt-5" />
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gold-400">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-white/75 transition-colors hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/donate" className="text-white/75 transition-colors hover:text-white">
                Give / Donate
              </Link>
            </li>
            <li>
              <Link href="/portal" className="text-white/75 transition-colors hover:text-white">
                Member Portal
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gold-400">
            Service Times
          </h3>
          <ul className="mt-4 space-y-3 text-sm">
            {site.serviceTimes.map((s) => (
              <li key={s.name}>
                <span className="block text-white/90">{s.name}</span>
                <span className="text-white/55">{s.time}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gold-400">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/75">
            <li className="flex gap-2.5">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              {site.address}
            </li>
            <li className="flex gap-2.5">
              <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:text-white">
                {site.phone}
              </a>
            </li>
            <li className="flex gap-2.5">
              <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <a href={`mailto:${site.email}`} className="hover:text-white">
                {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col items-center justify-between gap-3 py-5 text-xs text-white/50 sm:flex-row">
          <p>
            © {year} {site.name}. All rights reserved.
          </p>
          <p>
            All content on this website is the property of {site.name} and may not be reproduced
            without permission.
          </p>
        </div>
      </div>
    </footer>
  );
}
