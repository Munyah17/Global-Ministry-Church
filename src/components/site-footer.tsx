import Link from "next/link";
import { site } from "@/lib/site";
import { MailIcon, MapPinIcon, PhoneIcon } from "./icons";
import { SocialLinks } from "./social-links";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-navy-950 text-white">
      <div className="container-site grid gap-6 py-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Talitha Cumi Global Ministries"
              className="h-7 w-7 rounded-full object-cover ring-1 ring-white/20"
            />
            <span className="leading-tight">
              <span className="font-display block text-xs font-bold">Talitha Cumi</span>
              <span className="block text-[0.5rem] font-semibold uppercase tracking-[0.3em] text-gold-400">
                Global Ministries
              </span>
            </span>
          </Link>
          <p className="mt-2 text-[0.65rem] font-semibold text-gold-400">{site.motto}</p>
          <SocialLinks className="mt-2.5" />
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">Explore</h3>
          <ul className="mt-3 space-y-2 text-xs">
            {site.nav.slice(0, 5).map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-white/70 transition-colors hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">
            Service Times
          </h3>
          <ul className="mt-3 space-y-2 text-xs">
            {site.serviceTimes.map((s) => (
              <li key={s.name}>
                <span className="text-white/85">{s.name}</span>
                <span className="text-white/50"> · {s.time}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold-400">Contact</h3>
          <ul className="mt-3 space-y-2 text-xs text-white/70">
            <li className="flex gap-2">
              <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" />
              {site.address}
            </li>
            <li className="flex gap-2">
              <PhoneIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" />
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:text-white">
                {site.phone}
              </a>
            </li>
            <li className="flex gap-2">
              <MailIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" />
              <a href={`mailto:${site.email}`} className="hover:text-white">
                {site.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col items-center justify-between gap-2 py-4 text-[0.65rem] text-white/50 sm:flex-row">
          <p>
            © {year} {site.name}. All rights reserved.{" "}
            <a
              href="https://globalspaceweb.co.zw"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-gold-400 transition-colors hover:text-gold-300"
            >
              Developed and Powered By Global Space Web
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
