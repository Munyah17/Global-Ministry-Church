import { site } from "@/lib/site";
import { socialIcons } from "./icons";

type SocialLink = { id: string; label: string; href: string };

export function SocialLinks({
  className = "",
  links = site.socials,
}: {
  className?: string;
  links?: SocialLink[];
}) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {links.map((s) => {
        const Icon = socialIcons[s.id];
        return (
          <a
            key={`${s.id}-${s.href}`}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            title={s.label}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/70 ring-1 ring-white/15 transition-colors hover:bg-gold-500 hover:text-navy-950"
          >
            {Icon ? <Icon className="h-4.5 w-4.5" /> : s.label}
          </a>
        );
      })}
    </div>
  );
}
