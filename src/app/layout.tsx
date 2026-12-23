import type { Metadata } from "next";
import { Lexend, Space_Grotesk } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/lib/site";
import { getSiteConfig, themeCssVariables } from "@/lib/site-config";
import "./globals.css";

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-grotesk",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig();
  const title = `${config.identity.name} — ${config.identity.tagline}`;
  return {
    metadataBase: new URL(site.url),
    title: {
      default: title,
      template: `%s · ${config.identity.name}`,
    },
    description: config.identity.description,
    keywords: [
      "ministry",
      config.identity.shortName,
      config.identity.name,
      "worship",
      "sermons",
      "five-fold ministry",
      "Mark 5:41",
    ],
    openGraph: {
      type: "website",
      siteName: config.identity.name,
      title,
      description: config.identity.description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: config.identity.description,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const config = await getSiteConfig();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: config.identity.name,
    description: config.identity.description,
    url: site.url,
    email: config.identity.email,
    telephone: config.identity.phone,
    address: config.identity.address,
    sameAs: config.socials.map((s) => s.href),
  };
  const headerConfig = {
    name: config.identity.name,
    shortName: config.identity.shortName,
    logoUrl: config.identity.logoUrl,
    nav: config.navigation.primary,
    grow: config.navigation.grow,
    giveLabel: config.navigation.giveLabel,
  };

  return (
    <html
      lang="en"
      className={`${lexend.variable} ${spaceGrotesk.variable} h-full antialiased`}
      style={themeCssVariables(config.appearance) as React.CSSProperties}
    >
      <body className="flex min-h-full flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <SiteHeader config={headerConfig} />
        <main className="flex-1">{children}</main>
        <SiteFooter config={config} />
      </body>
    </html>
  );
}
