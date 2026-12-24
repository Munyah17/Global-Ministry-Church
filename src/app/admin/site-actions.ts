"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAdminAction } from "@/lib/admin-service";
import { requireAdminPermission } from "@/lib/admin-access";
import type { Permission } from "@/lib/rbac";
import {
  normalizeHexColor,
  SITE_CONFIG_KEYS,
} from "@/lib/site-config";
async function serviceOrFail(permission: Permission) {
  return (await requireAdminPermission(permission)).sb;
}

type ServiceClient = Awaited<ReturnType<typeof serviceOrFail>>;

function fail(message: string): never {
  redirect(`/admin/site?error=${encodeURIComponent(message)}`);
}

function clean(fd: FormData, key: string, max: number, label: string) {
  const value = String(fd.get(key) ?? "").trim();
  if (value.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return value;
}

function validHref(value: string, external = true) {
  if (!value || value.length > 300 || /[\s\x00-\x1f]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (!external) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function requireHref(value: string, label: string, external = true) {
  if (!validHref(value, external)) {
    throw new Error(`${label} must start with / or be a secure https:// link, without spaces.`);
  }
  return value;
}

function readColor(fd: FormData, key: string, label: string) {
  const raw = clean(fd, key, 20, label);
  if (!raw) return "";
  const hex = normalizeHexColor(raw);
  if (!hex) throw new Error(`${label} must be a valid hex colour such as #e2a020.`);
  return hex;
}

function readEmail(fd: FormData, key: string, label: string) {
  const value = clean(fd, key, 160, label);
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new Error(`${label} must be a valid email address.`);
  }
  return value;
}

function lines(fd: FormData, key: string) {
  return String(fd.get(key) ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function paragraphs(fd: FormData, key: string, maxItems: number, label: string) {
  const items = String(fd.get(key) ?? "")
    .split(/\r?\n\s*\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (items.length > maxItems) throw new Error(`${label} allows at most ${maxItems} paragraphs.`);
  if (items.some((item) => item.length > 1500)) {
    throw new Error(`${label} paragraphs must be 1,500 characters or fewer.`);
  }
  return items;
}

function simpleLines(
  fd: FormData,
  key: string,
  label: string,
  maxItems: number,
  maxLength = 700
) {
  const items = lines(fd, key);
  if (items.length > maxItems) throw new Error(`${label} allows at most ${maxItems} lines.`);
  if (items.some((item) => item.length > maxLength)) {
    throw new Error(`${label} lines must be ${maxLength} characters or fewer.`);
  }
  return items;
}

function structuredLines(
  fd: FormData,
  key: string,
  parts: number,
  label: string,
  example: string,
  options: { min?: number; max: number; exact?: number }
) {
  const rows = lines(fd, key).map((line, index) => {
    const pieces = line.split("|").map((piece) => piece.trim());
    if (pieces.length !== parts || pieces.some((piece) => !piece)) {
      throw new Error(`${label}, line ${index + 1}: use the format “${example}”.`);
    }
    if (pieces.some((piece) => piece.length > 900)) {
      throw new Error(`${label}, line ${index + 1}: keep each part under 900 characters.`);
    }
    return pieces;
  });
  if (options.exact && rows.length > 0 && rows.length !== options.exact) {
    throw new Error(`${label} needs exactly ${options.exact} lines, or leave it blank to use the default.`);
  }
  if (rows.length > options.max) throw new Error(`${label} allows at most ${options.max} lines.`);
  if (options.min && rows.length > 0 && rows.length < options.min) {
    throw new Error(`${label} needs at least ${options.min} lines, or leave it blank to use the default.`);
  }
  return rows;
}

function revalidateSite() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/contact");
  revalidatePath("/admin/site");
}

async function persist(
  sb: ServiceClient,
  key: string,
  payload: unknown,
  description: string,
  section: string
) {
  const { error } = await sb.from("site_settings").upsert(
    {
      key,
      value: JSON.stringify(payload),
      description,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  if (error) fail("The settings table is not available. Check the Supabase migration and try again.");
  await logAdminAction({
    action: "save_site_section",
    entity: "site_settings",
    entityId: key,
    summary: section,
  });
  revalidateSite();
  redirect(`/admin/site?saved=${encodeURIComponent(section)}#${section}`);
}

function buildOrFail<T>(build: () => T) {
  try {
    return build();
  } catch (error) {
    fail(error instanceof Error ? error.message : "Please check the highlighted section and try again.");
  }
}

export async function saveIdentitySettings(formData: FormData) {
  const sb = await serviceOrFail("site.identity.manage");
  const payload = buildOrFail(() => ({
    name: clean(formData, "name", 160, "Ministry name"),
    shortName: clean(formData, "shortName", 100, "Short name"),
    tagline: clean(formData, "tagline", 240, "Tagline"),
    motto: clean(formData, "motto", 240, "Motto"),
    subtitle: clean(formData, "subtitle", 500, "Subtitle"),
    description: clean(formData, "description", 1000, "Description"),
    email: readEmail(formData, "email", "Email"),
    phone: clean(formData, "phone", 100, "Phone"),
    address: clean(formData, "address", 300, "Address"),
    logoUrl: requireHref(
      clean(formData, "logoUrl", 500, "Logo URL") || "/logo.png",
      "Logo URL"
    ),
  }));
  await persist(sb, SITE_CONFIG_KEYS.identity, payload, "CMS site identity and contact details", "identity");
}

export async function saveAppearanceSettings(formData: FormData) {
  const sb = await serviceOrFail("site.appearance.manage");
  const payload = buildOrFail(() => ({
    navy: readColor(formData, "navy", "Navy colour"),
    gold: readColor(formData, "gold", "Gold colour"),
    cream: readColor(formData, "cream", "Cream colour"),
  }));
  await persist(sb, SITE_CONFIG_KEYS.appearance, payload, "CMS theme colours", "appearance");
}

export async function saveNavigationSettings(formData: FormData) {
  const sb = await serviceOrFail("site.navigation.manage");
  const payload = buildOrFail(() => {
    const parseNav = (field: string, label: string) =>
      structuredLines(formData, field, 2, label, "About Us | /about", { min: 1, max: 12 }).map(
        ([navLabel, href]) => ({
          label: navLabel,
          href: requireHref(href, `${label} link`),
        })
      );
    return {
      primary: parseNav("primary", "Main navigation"),
      grow: parseNav("grow", "Grow navigation"),
      giveLabel: clean(formData, "giveLabel", 60, "Give button label"),
    };
  });
  await persist(sb, SITE_CONFIG_KEYS.navigation, payload, "CMS navigation", "navigation");
}

export async function saveSocialSettings(formData: FormData) {
  const sb = await serviceOrFail("site.identity.manage");
  const payload = buildOrFail(() => {
    const allowed = new Set(["facebook", "whatsapp", "instagram", "twitter", "tiktok", "linkedin"]);
    const links = structuredLines(
      formData,
      "links",
      3,
      "Social links",
      "facebook | Facebook | https://facebook.com/your-page",
      { min: 1, max: 6 }
    ).map(([id, label, href]) => {
      const platform = id.toLowerCase();
      if (!allowed.has(platform)) {
        throw new Error("Social platform must be facebook, whatsapp, instagram, twitter, tiktok or linkedin.");
      }
      return { id: platform, label, href: requireHref(href, "Social link") };
    });
    return { links };
  });
  await persist(sb, SITE_CONFIG_KEYS.socials, payload, "CMS social media links", "social");
}

export async function saveFooterSettings(formData: FormData) {
  const sb = await serviceOrFail("site.identity.manage");
  const payload = buildOrFail(() => ({
    motto: clean(formData, "motto", 240, "Footer motto"),
    creditLabel: clean(formData, "creditLabel", 180, "Credit label"),
    creditHref: requireHref(
      clean(formData, "creditHref", 300, "Credit link") || "https://globalspaceweb.co.zw",
      "Credit link"
    ),
    showServiceTimes: formData.get("showServiceTimes") === "on",
  }));
  await persist(sb, SITE_CONFIG_KEYS.footer, payload, "CMS footer content", "footer");
}

export async function saveServiceTimeSettings(formData: FormData) {
  const sb = await serviceOrFail("site.identity.manage");
  const payload = buildOrFail(() => ({
    items: structuredLines(
      formData,
      "items",
      2,
      "Service times",
      "Power Hour — Preaching & Teaching | Mondays · 8:00–9:00 PM · Google Meet",
      { min: 1, max: 6 }
    ).map(([name, time]) => ({ name, time })),
  }));
  await persist(sb, SITE_CONFIG_KEYS.serviceTimes, payload, "CMS fallback service times", "services");
}

export async function saveHomeSettings(formData: FormData) {
  const sb = await serviceOrFail("site.pages.manage");
  const payload = buildOrFail(() => ({
    serviceEyebrow: clean(formData, "serviceEyebrow", 120, "Service strip eyebrow"),
    serviceVerse: clean(formData, "serviceVerse", 500, "Service strip verse"),
    serviceVerseRef: clean(formData, "serviceVerseRef", 120, "Service verse reference"),
    welcomeEyebrow: clean(formData, "welcomeEyebrow", 120, "Welcome eyebrow"),
    welcomeTitle: clean(formData, "welcomeTitle", 180, "Welcome title"),
    welcomeBody: clean(formData, "welcomeBody", 2000, "Welcome body"),
    welcomeBullets: simpleLines(formData, "welcomeBullets", "Welcome bullets", 6),
    welcomePrimaryLabel: clean(formData, "welcomePrimaryLabel", 80, "Welcome first button"),
    welcomeSecondaryLabel: clean(formData, "welcomeSecondaryLabel", 80, "Welcome second button"),
    verseEyebrow: clean(formData, "verseEyebrow", 120, "Verse eyebrow"),
    verseText: clean(formData, "verseText", 800, "Verse text"),
    verseReference: clean(formData, "verseReference", 120, "Verse reference"),
    pillarsEyebrow: clean(formData, "pillarsEyebrow", 160, "Pillars eyebrow"),
    pillarsTitle: clean(formData, "pillarsTitle", 180, "Pillars title"),
    pillarsIntro: clean(formData, "pillarsIntro", 800, "Pillars introduction"),
    pillars: structuredLines(
      formData,
      "pillars",
      3,
      "Pillars",
      "Intercession | Prayer covering the watches | Psalm 91",
      { exact: 4, max: 4 }
    ).map(([title, description, verse]) => ({ title, description, verse })),
    ministryEyebrow: clean(formData, "ministryEyebrow", 120, "Ministry eyebrow"),
    ministryTitle: clean(formData, "ministryTitle", 180, "Ministry title"),
    ministryIntro: clean(formData, "ministryIntro", 800, "Ministry introduction"),
    ministryLinkLabel: clean(formData, "ministryLinkLabel", 100, "Ministry link label"),
    rhythms: structuredLines(
      formData,
      "rhythms",
      4,
      "Daily rhythm cards",
      "Daily Devotion | Scripture for the day | Read today's devotion | /devotions",
      { exact: 3, max: 3 }
    ).map(([title, description, cta, href]) => ({
      title,
      description,
      cta,
      href: requireHref(href, "Daily rhythm link", false),
    })),
    eventsEyebrow: clean(formData, "eventsEyebrow", 120, "Events eyebrow"),
    eventsTitle: clean(formData, "eventsTitle", 180, "Events title"),
    eventsLinkLabel: clean(formData, "eventsLinkLabel", 100, "Events link label"),
    newsEyebrow: clean(formData, "newsEyebrow", 120, "News eyebrow"),
    newsTitle: clean(formData, "newsTitle", 180, "News title"),
    newsLinkLabel: clean(formData, "newsLinkLabel", 100, "News link label"),
    newsEmpty: clean(formData, "newsEmpty", 300, "News empty message"),
    givingEyebrow: clean(formData, "givingEyebrow", 120, "Giving eyebrow"),
    givingTitle: clean(formData, "givingTitle", 180, "Giving title"),
    givingBody: clean(formData, "givingBody", 1000, "Giving body"),
    givingVerse: clean(formData, "givingVerse", 400, "Giving verse"),
    givingButtonLabel: clean(formData, "givingButtonLabel", 80, "Giving button label"),
  }));
  await persist(sb, SITE_CONFIG_KEYS.home, payload, "CMS homepage copy", "home");
}

export async function saveContactSettings(formData: FormData) {
  const sb = await serviceOrFail("site.identity.manage");
  const payload = buildOrFail(() => ({
    eyebrow: clean(formData, "eyebrow", 120, "Contact eyebrow"),
    title: clean(formData, "title", 180, "Contact title"),
    intro: clean(formData, "intro", 800, "Contact introduction"),
    formTitle: clean(formData, "formTitle", 180, "Form title"),
    formIntro: clean(formData, "formIntro", 500, "Form introduction"),
    visitTitle: clean(formData, "visitTitle", 120, "Visit card title"),
    speakTitle: clean(formData, "speakTitle", 160, "Contacts card title"),
    speakIntro: clean(formData, "speakIntro", 400, "Contacts introduction"),
    serviceTimesTitle: clean(formData, "serviceTimesTitle", 120, "Service times title"),
    enquiryContacts: structuredLines(
      formData,
      "enquiryContacts",
      3,
      "Enquiry contacts",
      "Apostle Ococo | General enquiries | Phone / WhatsApp — coming soon",
      { min: 1, max: 6 }
    ).map(([name, area, contact]) => ({ name, area, contact })),
  }));
  await persist(sb, SITE_CONFIG_KEYS.contact, payload, "CMS contact page copy", "contact");
}

export async function saveAboutSettings(formData: FormData) {
  const sb = await serviceOrFail("site.pages.manage");
  const payload = buildOrFail(() => ({
    eyebrow: clean(formData, "eyebrow", 120, "About eyebrow"),
    title: clean(formData, "title", 180, "About title"),
    intro: clean(formData, "intro", 500, "About introduction"),
    storyEyebrow: clean(formData, "storyEyebrow", 120, "Story eyebrow"),
    storyTitle: clean(formData, "storyTitle", 240, "Story title"),
    storyParagraphs: paragraphs(formData, "storyParagraphs", 12, "Story"),
    missionTitle: clean(formData, "missionTitle", 120, "Mission title"),
    missionBody: clean(formData, "missionBody", 1500, "Mission body"),
    visionTitle: clean(formData, "visionTitle", 120, "Vision title"),
    visionBody: clean(formData, "visionBody", 1500, "Vision body"),
    founderTitle: clean(formData, "founderTitle", 160, "Founder card title"),
    founderBody: clean(formData, "founderBody", 1200, "Founder card body"),
    joinTitle: clean(formData, "joinTitle", 120, "Join us title"),
    founderName: clean(formData, "founderName", 140, "Founder name"),
    founderRole: clean(formData, "founderRole", 140, "Founder role"),
    founderContact: clean(formData, "founderContact", 140, "Founder contact"),
    founderPhoto: requireHref(
      clean(formData, "founderPhoto", 500, "Founder photo") || "/leaders/apostle-karene-chingwanangwana.jpg",
      "Founder photo"
    ),
    welcomeEyebrow: clean(formData, "welcomeEyebrow", 160, "Founder welcome eyebrow"),
    welcomeTitle: clean(formData, "welcomeTitle", 200, "Founder welcome title"),
    welcomeParagraphs: paragraphs(formData, "welcomeParagraphs", 20, "Founder welcome"),
    welcomeClosing: clean(formData, "welcomeClosing", 300, "Welcome closing line"),
    welcomeSignoff: clean(formData, "welcomeSignoff", 120, "Welcome sign-off"),
    welcomeRole: clean(formData, "welcomeRole", 200, "Welcome role line"),
    nameEyebrow: clean(formData, "nameEyebrow", 120, "Name section eyebrow"),
    nameTitle: clean(formData, "nameTitle", 240, "Name section title"),
    nameIntro: clean(formData, "nameIntro", 1500, "Name section introduction"),
    nameCards: structuredLines(
      formData,
      "nameCards",
      3,
      "Name story cards",
      "I | A ruler on his face | Jairus came low with the need named plainly.",
      { exact: 4, max: 4 }
    ).map(([n, title, body]) => ({ n, title, body })),
    valuesEyebrow: clean(formData, "valuesEyebrow", 160, "Values eyebrow"),
    valuesTitle: clean(formData, "valuesTitle", 160, "Values title"),
    values: structuredLines(
      formData,
      "values",
      2,
      "Values",
      "The Word First | Scripture is our foundation.",
      { min: 3, max: 9 }
    ).map(([title, body]) => ({ title, body })),
    characterEyebrow: clean(formData, "characterEyebrow", 200, "Character eyebrow"),
    characterTitle: clean(formData, "characterTitle", 200, "Character title"),
    characterIntro: clean(formData, "characterIntro", 500, "Character introduction"),
    characterBullets: simpleLines(formData, "characterBullets", "Character bullets", 8),
    aimEyebrow: clean(formData, "aimEyebrow", 120, "Aim eyebrow"),
    aims: simpleLines(formData, "aims", "Aims", 10),
    rulesEyebrow: clean(formData, "rulesEyebrow", 160, "Rules eyebrow"),
    rulesTitle: clean(formData, "rulesTitle", 200, "Rules title"),
    rulesIntro: clean(formData, "rulesIntro", 800, "Rules introduction"),
    rules: simpleLines(formData, "rules", "Rules", 20),
    leadershipEyebrow: clean(formData, "leadershipEyebrow", 160, "Leadership eyebrow"),
    leadershipTitle: clean(formData, "leadershipTitle", 160, "Leadership title"),
    leadershipIntro: clean(formData, "leadershipIntro", 500, "Leadership introduction"),
    ctaTitle: clean(formData, "ctaTitle", 200, "Closing title"),
    ctaBody: clean(formData, "ctaBody", 500, "Closing body"),
    ctaButtonLabel: clean(formData, "ctaButtonLabel", 100, "Closing button label"),
  }));
  await persist(sb, SITE_CONFIG_KEYS.about, payload, "CMS about page copy", "about");
}

export async function resetSiteSection(formData: FormData) {
  const sb = await serviceOrFail("site.pages.manage");
  const section = String(formData.get("section") ?? "");
  const key = SITE_CONFIG_KEYS[section as keyof typeof SITE_CONFIG_KEYS];
  if (!key) fail("Unknown settings section.");
  const { error } = await sb.from("site_settings").delete().eq("key", key);
  if (error) fail("The settings table is not available. Check the Supabase migration and try again.");
  await logAdminAction({
    action: "reset_site_section",
    entity: "site_settings",
    entityId: key,
    summary: section,
  });
  revalidateSite();
  redirect(`/admin/site?reset=${encodeURIComponent(section)}#${section}`);
}
