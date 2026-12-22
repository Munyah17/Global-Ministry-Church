import { createServiceSupabase, serviceConfigured } from "./supabase";

export type HeroSlide = {
  id: string;
  title: string;
  description: string;
  image: string;
  overlay: number; // 0–100 — how dark the translucent veil over the image is
  cta1Label: string;
  cta1Href: string;
  cta2Label: string;
  cta2Href: string;
  published: boolean;
  sort: number;
};

export const HERO_SETTINGS_KEY = "hero_slides";
export const MAX_HERO_SLIDES = 10;

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "default-1",
    title: "Little girl, I say to you, arise.",
    description: "Transforming lives through biblical truths — anchoring men and women in Christ.",
    image: "/hero-bg.svg",
    overlay: 70,
    cta1Label: "Join the family",
    cta1Href: "/contact",
    cta2Label: "Donate",
    cta2Href: "/donate",
    published: true,
    sort: 0,
  },
  {
    id: "default-2",
    title: "Rise and give thanks.",
    description:
      "A three-day fast of thanksgiving and consecration — ending with crossover prayer as we step into 2027.",
    image: "/hero-bg.svg",
    overlay: 70,
    cta1Label: "Event details",
    cta1Href: "/news/rise-and-give-thanks-2026",
    cta2Label: "Give now",
    cta2Href: "/donate",
    published: true,
    sort: 1,
  },
];

export function parseHeroSlides(raw: string | null | undefined): HeroSlide[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as Partial<HeroSlide>[];
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((s) => s && typeof s.title === "string" && s.title.trim())
      .map((s, i) => ({
        id: String(s.id ?? `s${i}`),
        title: String(s.title),
        description: String(s.description ?? ""),
        image: String(s.image ?? "/hero-bg.svg"),
        overlay: Math.min(100, Math.max(0, Number(s.overlay ?? 70))),
        cta1Label: String(s.cta1Label ?? ""),
        cta1Href: String(s.cta1Href ?? ""),
        cta2Label: String(s.cta2Label ?? ""),
        cta2Href: String(s.cta2Href ?? ""),
        published: s.published !== false,
        sort: Number(s.sort) || i,
      }))
      .sort((a, b) => a.sort - b.sort)
      .slice(0, MAX_HERO_SLIDES);
  } catch {
    return [];
  }
}

async function readRawSlides() {
  const sb = createServiceSupabase();
  const { data } = await sb
    .from("site_settings")
    .select("value")
    .eq("key", HERO_SETTINGS_KEY)
    .maybeSingle();
  return parseHeroSlides(data?.value as string | undefined);
}

/** All slides (incl. hidden) for the admin page. Empty when not configured. */
export async function getAdminHeroSlides(): Promise<HeroSlide[]> {
  return serviceConfigured() ? readRawSlides() : [];
}

/** Published slides for the homepage; falls back to the built-in defaults. */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  if (!serviceConfigured()) return DEFAULT_HERO_SLIDES;
  try {
    const slides = (await readRawSlides()).filter((s) => s.published);
    return slides.length ? slides : DEFAULT_HERO_SLIDES;
  } catch {
    return DEFAULT_HERO_SLIDES;
  }
}
