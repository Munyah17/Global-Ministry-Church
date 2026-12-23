import Link from "next/link";
import type { SiteConfig } from "@/lib/site-config";
import { MailIcon, MapPinIcon, PhoneIcon } from "./icons";
import { SocialLinks } from "./social-links";

export function SiteFooter({ config }: { config: SiteConfig }) {
  const year = new Date().getFullYear();
  const identity = config.identity;
  const brandSuffix = identity.name.toLowerCase().startsWith(identity.shortName.toLowerCase())
    ? identity.name.slice(identity.shortName.length).trim()
    : "";
  const showServiceTimes = config.footer.showServiceTimes;

  return (
    <footer className="bg-navy-950 text-white">
      <div
        className={`container-site grid gap-8 py-10 sm:grid-cols-2 ${
          showServiceTimes ? "lg:grid-cols-4" : "lg:grid-cols-3"
        }`}
      >
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={identity.logoUrl}
              alt={identity.name}
              className="h-10 w-10 rounded-full object-cover ring-1 ring-white/20"
            />
            <span className="leading-tight">
              <span className="font-display block text-base font-bold">{identity.shortName}</span>
              {brandSuffix && (
                <span className="block text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-gold-400">
                  {brandSuffix}
                </span>
              )}
            </span>
          </Link>
          <p className="mt-3 text-sm font-semibold text-gold-400">{config.footer.motto}</p>
          <SocialLinks className="mt-4" links={config.socials} />
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gold-400">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {config.navigation.primary.slice(0, 5).map((item) => (
              <li key={`${item.href}-${item.label}`}>
                <Link href={item.href} className="text-white/75 transition-colors hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {showServiceTimes && (
          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gold-400">
              Service Times
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {config.serviceTimes.map((s) => (
                <li key={`${s.name}-${s.time}`}>
                  <span className="text-white/85">{s.name}</span>
                  <span className="text-white/50"> · {s.time}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-gold-400">Contact</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li className="flex gap-2.5">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              {identity.address}
            </li>
            <li className="flex gap-2.5">
              <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <a href={`tel:${identity.phone.replace(/\s/g, "")}`} className="hover:text-white">
                {identity.phone}
              </a>
            </li>
            <li className="flex gap-2.5">
              <MailIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
              <a href={`mailto:${identity.email}`} className="hover:text-white">
                {identity.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col items-center justify-between gap-3 py-5 text-xs text-white/50 sm:flex-row">
          <p>
            © {year} {identity.name}. All rights reserved.{" "}
            <a
              href={config.footer.creditHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gold-400 transition-colors hover:text-gold-300"
            >
              {config.footer.creditLabel}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
