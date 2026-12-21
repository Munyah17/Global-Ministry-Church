type IconProps = { className?: string };

const S = ({ className }: IconProps) => className ?? "h-5 w-5";

export function LogoMark({ className = "h-9 w-9" }: IconProps) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2.5" opacity="0.35" />
      <circle cx="24" cy="24" r="15" stroke="currentColor" strokeWidth="2" opacity="0.55" />
      <path
        d="M24 8v28M17 17h14"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FacebookIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={S(p)} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.52l.38-2.93H13.5V8.7c0-.85.24-1.43 1.46-1.43h1.56V4.64a20 20 0 0 0-2.27-.12c-2.25 0-3.79 1.37-3.79 3.9v2.15H7.92v2.93h2.54V21h3.04Z" />
    </svg>
  );
}

export function InstagramIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function WhatsAppIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={S(p)} aria-hidden="true">
      <path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.9-1.3A9.5 9.5 0 1 0 12 2.5Zm0 1.7a7.8 7.8 0 1 1-4 14.5l-.3-.2-2.9.8.8-2.8-.2-.3A7.8 7.8 0 0 1 12 4.2Zm-3 3.5c-.2 0-.5.1-.7.3-.7.7-1 1.7-.6 2.7.5 1.3 1.4 2.8 2.7 4a11.6 11.6 0 0 0 3.9 2.2c.9.3 1.7.1 2.3-.4l.8-.9c.2-.2.2-.5.1-.7l-.8-1.2a.7.7 0 0 0-.9-.2l-1 .5c-.2.1-.5.1-.7 0a8.8 8.8 0 0 1-3-2.7c-.2-.3-.2-.5-.1-.7l.5-1c.1-.3.1-.6-.1-.8L9.4 7.9a.7.7 0 0 0-.4-.2Z" />
    </svg>
  );
}

export function TwitterIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={S(p)} aria-hidden="true">
      <path d="M17.3 4h2.9l-6.4 7.3L21.3 20h-5.9l-4.6-6-5.3 6H2.6l6.8-7.8L2.7 4h6l4.2 5.5L17.3 4Zm-1 14.3h1.6L7.9 5.6H6.2l10.1 12.7Z" />
    </svg>
  );
}

export function TikTokIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={S(p)} aria-hidden="true">
      <path d="M16.6 3c.35 2.1 1.7 3.7 3.9 4v3a7.3 7.3 0 0 1-3.9-1.2v6.1a6.1 6.1 0 1 1-6.1-6.1c.3 0 .7 0 1 .1v3.1a3 3 0 1 0 2.1 2.9V3h3Z" />
    </svg>
  );
}

export function LinkedInIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={S(p)} aria-hidden="true">
      <path d="M6.9 8.6H4v11.4h2.9V8.6ZM5.4 3.5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4ZM9.8 8.6h2.8v1.6h.04c.4-.75 1.37-1.85 3.13-1.85 3.35 0 4.23 2.05 4.23 5.1V20h-2.9v-5.9c0-1.4-.03-3.2-1.98-3.2-2 0-2.3 1.55-2.3 3.1V20H9.8V8.6Z" />
    </svg>
  );
}

export function MailIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </svg>
  );
}

export function PhoneIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M5 4h4l1.5 4.5L8 10a13 13 0 0 0 6 6l1.5-2.5L20 15v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" strokeLinejoin="round" />
    </svg>
  );
}

export function MapPinIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export function ClockIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" strokeLinecap="round" />
    </svg>
  );
}

export function HeartIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.3 7.5 3.7 4.5 7 4.5c2 0 3.7 1.1 5 2.9 1.3-1.8 3-2.9 5-2.9 3.3 0 5.7 3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4Z" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={S(p)} aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={S(p)} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowRightIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={S(p)} aria-hidden="true">
      <path d="M4 12h16m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CalendarIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 10h16M8 3v4m8-4v4" strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={S(p)} aria-hidden="true">
      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
    </svg>
  );
}

export function EditIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="m14.5 5.5 4 4L8 20H4v-4L14.5 5.5Z" strokeLinejoin="round" />
      <path d="m13 7 4 4" />
    </svg>
  );
}

export function TrashIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M5 7h14M9 7V4h6v3m-8.5 0 .8 13h9.4l.8-13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function InboxIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M3 13l2.7-8h12.6L21 13v6H3v-6Z" strokeLinejoin="round" />
      <path d="M3 13h5l1.5 2.5h5L16 13h5" />
    </svg>
  );
}

export function BankIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="m3 9 9-5.5L21 9M4 9v10m4-10v10m4-10v10m4-10v10m4-10v10M3 21h18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CardIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3 10h18M7 15h4" strokeLinecap="round" />
    </svg>
  );
}

export function MobileIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
      <path d="M11 17.5h2" strokeLinecap="round" />
    </svg>
  );
}

export function BibleIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z" strokeLinejoin="round" />
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M12 6v5m-2-3h4" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={S(p)} aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EyeIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function GridIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </svg>
  );
}

export function DocIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M6 3.5h8L19 8.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      <path d="M14 3.5V8.5h5M8.5 12.5h7M8.5 16h7" strokeLinecap="round" />
    </svg>
  );
}

export function ImageIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m4.5 18.5 5-5 3.5 3.5 3-3 3.5 3.5" strokeLinejoin="round" />
    </svg>
  );
}

export function MicIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" strokeLinecap="round" />
    </svg>
  );
}

export function BellIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2.5h-15L6 16Z" strokeLinejoin="round" />
      <path d="M10 20.5a2.2 2.2 0 0 0 4 0" strokeLinecap="round" />
    </svg>
  );
}

export function StarIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" strokeLinejoin="round" />
    </svg>
  );
}

export function BoltIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M13 2.5 4.5 13.5H11l-1 8L18.5 10.5H12l1-8Z" strokeLinejoin="round" />
    </svg>
  );
}

export function CapIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="m2.5 9 9.5-4.5L21.5 9 12 13.5 2.5 9Z" strokeLinejoin="round" />
      <path d="M6.5 11.5V16c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.5M21.5 9v6" strokeLinecap="round" />
    </svg>
  );
}

export function UsersIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 4.7a3.5 3.5 0 0 1 0 6.6M17.5 14.8a5.5 5.5 0 0 1 3 5.2" strokeLinecap="round" />
    </svg>
  );
}

export function GearIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.7m0 13v2.7M2.8 12h2.7m13 0h2.7M5.5 5.5l1.9 1.9m9.2 9.2 1.9 1.9m0-13-1.9 1.9M7.4 16.6l-1.9 1.9" strokeLinecap="round" />
    </svg>
  );
}

export function ShieldIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <path d="M12 3 4.5 6v5.2c0 4.6 3.2 8.3 7.5 9.8 4.3-1.5 7.5-5.2 7.5-9.8V6L12 3Z" strokeLinejoin="round" />
      <path d="m9 11.8 2.1 2.1 3.9-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KeyIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="4" />
      <path d="M11.5 11.5 20 20m-3.2-3.2 2.4-2.4M14.5 14.5l2-2" strokeLinecap="round" />
    </svg>
  );
}

export function BanIcon(p: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={S(p)} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="m6 6 12 12" strokeLinecap="round" />
    </svg>
  );
}

const ministryPaths: Record<string, React.ReactNode> = {
  music: (
    <>
      <path d="M9 18V6l10-2v11.5" strokeLinejoin="round" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
  children: (
    <>
      <circle cx="12" cy="7.5" r="3" />
      <path d="M6 21a6 6 0 0 1 12 0" strokeLinecap="round" />
    </>
  ),
  youth: (
    <>
      <path d="M12 3v18m0-18-3 3m3-3 3 3M7 21h10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 12h10" strokeLinecap="round" opacity="0.6" />
    </>
  ),
  prayer: (
    <>
      <path d="M7 11V6.5a5 5 0 0 1 10 0V11" strokeLinecap="round" />
      <path d="M8 11c-1.5 1.5-2 3-2 5a6 6 0 0 0 12 0c0-2-.5-3.5-2-5" strokeLinecap="round" />
      <path d="M12 13v3" strokeLinecap="round" />
    </>
  ),
  outreach: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.3 3.8 5.2 3.8 8.5s-1.3 6.2-3.8 8.5c-2.5-2.3-3.8-5.2-3.8-8.5S9.5 5.8 12 3.5Z" />
    </>
  ),
  women: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M12 12v8m-3.5-3.5h7" strokeLinecap="round" />
    </>
  ),
  men: (
    <>
      <circle cx="10" cy="14" r="5" />
      <path d="m13.5 10.5 6-6M15 4.5h4.5V9" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  media: (
    <>
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="m10.5 8.5 4.5 3-4.5 3v-6Z" fill="currentColor" stroke="none" />
      <path d="M9 21h6" strokeLinecap="round" />
    </>
  ),
};

export function MinistryIcon({ name, className = "h-7 w-7" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
      {ministryPaths[name] ?? ministryPaths.prayer}
    </svg>
  );
}

export const socialIcons: Record<string, (p: IconProps) => React.ReactNode> = {
  facebook: FacebookIcon,
  whatsapp: WhatsAppIcon,
  instagram: InstagramIcon,
  twitter: TwitterIcon,
  tiktok: TikTokIcon,
  linkedin: LinkedInIcon,
};
