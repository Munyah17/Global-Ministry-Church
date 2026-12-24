"use server";

import { revalidatePath } from "next/cache";
import { adminRole, roleAtLeast, type AdminRole } from "@/lib/auth";
import { GIVING_SETTING_KEYS } from "@/lib/giving-settings";
import {
  HERO_SETTINGS_KEY,
  MAX_HERO_SLIDES,
  parseHeroSlides,
  type HeroSlide,
} from "@/lib/hero-slides";
import { sendMail, smtpConfigured } from "@/lib/mail";
import { isManagedSiteSetting } from "@/lib/protected-settings";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

async function serviceOrFail(min: AdminRole = "admin") {
  const role = await adminRole();
  if (!roleAtLeast(role, min)) throw new Error("Unauthorised");
  if (!serviceConfigured()) throw new Error("Supabase service key not configured");
  return createServiceSupabase();
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const idOf = (fd: FormData) => Number(fd.get("id")) || null;

// ---------- events (staff) ----------
export async function upsertEvent(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  const event_date = str(formData, "event_date");
  if (!title || !event_date) return;
  const row = {
    title,
    event_date,
    start_time: str(formData, "start_time"),
    end_time: str(formData, "end_time"),
    location: str(formData, "location"),
    description: str(formData, "description"),
    image_url: str(formData, "image_url"),
    published: formData.get("published") === "on",
    updated_at: new Date().toISOString(),
  };
  const id = idOf(formData);
  if (id) await sb.from("events").update(row).eq("id", id);
  else await sb.from("events").insert(row);
  revalidatePath("/admin/events");
  revalidatePath("/");
  revalidatePath("/news");
}

export async function deleteEvent(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("events").delete().eq("id", id);
  revalidatePath("/admin/events");
  revalidatePath("/");
  revalidatePath("/news");
}

// ---------- programmes (staff) ----------
export async function upsertProgramme(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  if (!title) return;
  const row = {
    title,
    day_label: str(formData, "day_label"),
    time_label: str(formData, "time_label"),
    description: str(formData, "description"),
    sort_order: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
  };
  const id = idOf(formData);
  if (id) await sb.from("programmes").update(row).eq("id", id);
  else await sb.from("programmes").insert(row);
  revalidatePath("/admin/programmes");
  revalidatePath("/");
}

export async function deleteProgramme(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("programmes").delete().eq("id", id);
  revalidatePath("/admin/programmes");
  revalidatePath("/");
}

// ---------- media (staff) ----------
export async function upsertMedia(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  const url = str(formData, "url");
  if (!title || !url) return;
  const kind = str(formData, "kind") === "video" ? "video" : "image";
  const row = {
    kind,
    title,
    url,
    caption: str(formData, "caption"),
    published: formData.get("published") === "on",
  };
  const id = idOf(formData);
  if (id) await sb.from("media").update(row).eq("id", id);
  else await sb.from("media").insert(row);
  revalidatePath("/admin/media");
}

export async function deleteMedia(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("media").delete().eq("id", id);
  revalidatePath("/admin/media");
}

// ---------- donations (admin) ----------
export async function recordDonation(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const amount = Number(formData.get("amount"));
  if (!Number.isFinite(amount) || amount <= 0) return;
  const status = str(formData, "status");
  const row = {
    donor_name: str(formData, "donor_name"),
    donor_email: str(formData, "donor_email"),
    amount,
    currency: str(formData, "currency") || "USD",
    method: str(formData, "method") || "other",
    reference: str(formData, "reference"),
    status: ["pending", "received", "refunded"].includes(status) ? status : "received",
    note: str(formData, "note"),
    received_at: str(formData, "received_at") || new Date().toISOString().slice(0, 10),
  };
  const id = idOf(formData);
  if (id) await sb.from("donations").update(row).eq("id", id);
  else await sb.from("donations").insert(row);
  revalidatePath("/admin/donations");
}

export async function deleteDonation(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("donations").delete().eq("id", id);
  revalidatePath("/admin/donations");
}

// ---------- payment methods (admin) ----------
export async function upsertPaymentMethod(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const label = str(formData, "label");
  if (!label) return;
  const kind = ["bank", "card", "mobile", "other"].includes(str(formData, "kind"))
    ? str(formData, "kind")
    : "other";
  const row = {
    label,
    kind,
    details: str(formData, "details"),
    enabled: formData.get("enabled") === "on",
    sort_order: Number(formData.get("sort_order")) || 0,
  };
  const id = idOf(formData);
  if (id) await sb.from("payment_methods").update(row).eq("id", id);
  else await sb.from("payment_methods").insert(row);
  revalidatePath("/admin/payments");
  revalidatePath("/donate");
}

export async function deletePaymentMethod(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("payment_methods").delete().eq("id", id);
  revalidatePath("/admin/payments");
  revalidatePath("/donate");
}

// ---------- site settings (admin) ----------
export async function upsertSetting(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const key = str(formData, "key");
  if (!key) return;
  if (isManagedSiteSetting(key)) {
    throw new Error("This setting has a dedicated validated editor and cannot be changed here");
  }
  await sb.from("site_settings").upsert(
    {
      key,
      value: str(formData, "value"),
      description: str(formData, "description"),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  revalidatePath("/admin/settings");
  revalidatePath("/donate");
}

export async function deleteSetting(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const key = str(formData, "key");
  if (isManagedSiteSetting(key)) {
    throw new Error("This setting has a dedicated validated editor and cannot be deleted here");
  }
  if (key) await sb.from("site_settings").delete().eq("key", key);
  revalidatePath("/admin/settings");
  revalidatePath("/donate");
}

// Giving settings shown on /donate — stored as site_settings keys; blank
// fields fall back to the built-in defaults in src/lib/site.ts.
export async function upsertGivingSettings(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const now = new Date().toISOString();
  await sb.from("site_settings").upsert(
    GIVING_SETTING_KEYS.map((key) => ({
      key,
      value: str(formData, key),
      description: "Giving / donate page",
      updated_at: now,
    })),
    { onConflict: "key" }
  );
  revalidatePath("/admin/payments");
  revalidatePath("/donate");
}

// ---------- in-app mail (admin) ----------
export async function sendMailAction(formData: FormData) {
  const role = await adminRole();
  if (!roleAtLeast(role, "admin")) throw new Error("Unauthorised");
  if (!smtpConfigured()) throw new Error("SMTP not configured");
  const to = str(formData, "to");
  const subject = str(formData, "subject");
  const text = str(formData, "body");
  if (!to || !subject || !text) return;
  const esc = (s: string) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  await sendMail({
    to,
    subject,
    text,
    html: `<p style="white-space:pre-wrap">${esc(text)}</p>`,
  });
  revalidatePath("/admin/mail");
}

// ---------- leaders (super admin only — public-facing team roster) ----------
export async function upsertLeader(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const name = str(formData, "name");
  if (!name) return;
  const row = {
    name,
    role: str(formData, "role"),
    photo_url: str(formData, "photo_url"),
    contact: str(formData, "contact"),
    bio: str(formData, "bio"),
    sort_order: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
    updated_at: new Date().toISOString(),
  };
  const id = idOf(formData);
  if (id) await sb.from("leaders").update(row).eq("id", id);
  else await sb.from("leaders").insert(row);
  revalidatePath("/admin/leaders");
  revalidatePath("/about");
}

export async function deleteLeader(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const id = idOf(formData);
  if (id) await sb.from("leaders").delete().eq("id", id);
  revalidatePath("/admin/leaders");
  revalidatePath("/about");
}

// ---------- devotions (staff) ----------
export async function upsertDevotion(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  const devotion_date = str(formData, "devotion_date");
  if (!title || !devotion_date) return;
  const row = {
    title,
    devotion_date,
    scripture: str(formData, "scripture"),
    body: str(formData, "body"),
    prayer_points: str(formData, "prayer_points"),
    published: formData.get("published") === "on",
  };
  const id = idOf(formData);
  if (id) await sb.from("devotions").update(row).eq("id", id);
  else await sb.from("devotions").insert(row);
  revalidatePath("/admin/devotions");
  revalidatePath("/devotions");
}

export async function deleteDevotion(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("devotions").delete().eq("id", id);
  revalidatePath("/admin/devotions");
  revalidatePath("/devotions");
}

// ---------- power hours (staff) ----------
export async function upsertPowerHour(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  const session_date = str(formData, "session_date");
  if (!title || !session_date) return;
  const row = {
    title,
    session_date,
    speaker: str(formData, "speaker"),
    description: str(formData, "description"),
    poster_url: str(formData, "poster_url"),
    audio_url: str(formData, "audio_url"),
    video_url: str(formData, "video_url"),
    published: formData.get("published") === "on",
  };
  const id = idOf(formData);
  if (id) await sb.from("power_hours").update(row).eq("id", id);
  else await sb.from("power_hours").insert(row);
  revalidatePath("/admin/power-hours");
  revalidatePath("/power-hour");
}

export async function deletePowerHour(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("power_hours").delete().eq("id", id);
  revalidatePath("/admin/power-hours");
  revalidatePath("/power-hour");
}

// ---------- prayer points (staff) ----------
export async function upsertPrayerPoint(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  if (!title) return;
  const row = {
    title,
    points: str(formData, "points"),
    sort_order: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
  };
  const id = idOf(formData);
  if (id) await sb.from("prayer_points").update(row).eq("id", id);
  else await sb.from("prayer_points").insert(row);
  revalidatePath("/admin/healing");
  revalidatePath("/healing");
}

export async function deletePrayerPoint(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("prayer_points").delete().eq("id", id);
  revalidatePath("/admin/healing");
  revalidatePath("/healing");
}

// ---------- prayer requests (admin) ----------
export async function updatePrayerRequest(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (!id) return;
  const status = str(formData, "status");
  await sb
    .from("prayer_requests")
    .update({ status: ["new", "praying", "answered"].includes(status) ? status : "new" })
    .eq("id", id);
  revalidatePath("/admin/healing");
}

export async function deletePrayerRequest(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("prayer_requests").delete().eq("id", id);
  revalidatePath("/admin/healing");
}

// ---------- homepage hero slider (staff) — JSON in site_settings ----------
export async function upsertHeroSlide(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  if (!title) return;
  const { data } = await sb
    .from("site_settings")
    .select("value")
    .eq("key", HERO_SETTINGS_KEY)
    .maybeSingle();
  const slides = parseHeroSlides(data?.value as string | undefined);
  const id = str(formData, "id") || `s${Date.now().toString(36)}`;
  const overlayRaw = str(formData, "overlay");
  const slide: HeroSlide = {
    id,
    title,
    description: str(formData, "description"),
    image: str(formData, "image") || "/hero-bg.svg",
    overlay: overlayRaw === "" ? 70 : Math.min(100, Math.max(0, Number(overlayRaw))),
    cta1Label: str(formData, "cta1_label"),
    cta1Href: str(formData, "cta1_href"),
    cta2Label: str(formData, "cta2_label"),
    cta2Href: str(formData, "cta2_href"),
    sort: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
  };
  const idx = slides.findIndex((s) => s.id === id);
  if (idx >= 0) slides[idx] = slide;
  else if (slides.length < MAX_HERO_SLIDES) slides.push(slide);
  else return;
  slides.sort((a, b) => a.sort - b.sort);
  await sb.from("site_settings").upsert(
    {
      key: HERO_SETTINGS_KEY,
      value: JSON.stringify(slides),
      description: "Homepage hero slider (up to 10 slides)",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  revalidatePath("/admin/hero");
  revalidatePath("/");
}

export async function deleteHeroSlide(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = str(formData, "id");
  if (!id) return;
  const { data } = await sb
    .from("site_settings")
    .select("value")
    .eq("key", HERO_SETTINGS_KEY)
    .maybeSingle();
  const slides = parseHeroSlides(data?.value as string | undefined).filter((s) => s.id !== id);
  await sb.from("site_settings").upsert(
    {
      key: HERO_SETTINGS_KEY,
      value: JSON.stringify(slides),
      description: "Homepage hero slider (up to 10 slides)",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  revalidatePath("/admin/hero");
  revalidatePath("/");
}
