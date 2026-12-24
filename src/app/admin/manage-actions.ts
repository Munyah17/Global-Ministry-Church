"use server";

import { revalidatePath } from "next/cache";
import { logAdminAction } from "@/lib/admin-service";
import { adminHasPermission, requireAdminPermission } from "@/lib/admin-access";
import type { Permission } from "@/lib/rbac";
import { GIVING_SETTING_KEYS } from "@/lib/giving-settings";
import {
  HERO_SETTINGS_KEY,
  MAX_HERO_SLIDES,
  parseHeroSlides,
  type HeroSlide,
} from "@/lib/hero-slides";
import { sendMail, smtpConfigured } from "@/lib/mail";
import {
  DEFAULT_DEPARTMENTS,
  DEPARTMENTS_SETTINGS_KEY,
  MAX_DEPARTMENTS,
  parseDepartments,
  type Department,
} from "@/lib/departments";
import { isManagedSiteSetting } from "@/lib/protected-settings";
import { createServiceSupabase } from "@/lib/supabase";

async function serviceOrFail(permission: Permission) {
  return (await requireAdminPermission(permission)).sb;
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const idOf = (fd: FormData) => Number(fd.get("id")) || null;

type WriteResult = { error: { message: string } | null };

async function must(
  query: unknown,
  label: string,
  audit: { entityId?: string | number | null; summary?: string; metadata?: Record<string, unknown> } = {}
) {
  const { error } = await (query as Promise<WriteResult>);
  if (error) throw new Error(`${label}: ${error.message}`);
  const [verb, ...entityParts] = label.split(" ");
  await logAdminAction({
    action: verb === "save" ? "upsert" : verb,
    entity: entityParts.join("_") || "admin_record",
    entityId: audit.entityId,
    summary: audit.summary ?? label,
    metadata: audit.metadata,
  });
}

// ---------- events (staff) ----------
export async function upsertEvent(formData: FormData) {
  const sb = await serviceOrFail("events.edit");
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
  await must(
    id ? sb.from("events").update(row).eq("id", id) : sb.from("events").insert(row),
    "save events"
  );
  revalidatePath("/admin/events");
  revalidatePath("/");
  revalidatePath("/news");
}

export async function deleteEvent(formData: FormData) {
  const sb = await serviceOrFail("events.delete");
  const id = idOf(formData);
  if (id) await must(sb.from("events").delete().eq("id", id), "delete events");
  revalidatePath("/admin/events");
  revalidatePath("/");
  revalidatePath("/news");
}

// ---------- programmes (staff) ----------
export async function upsertProgramme(formData: FormData) {
  const sb = await serviceOrFail("programmes.manage");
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
  await must(
    id ? sb.from("programmes").update(row).eq("id", id) : sb.from("programmes").insert(row),
    "save programmes"
  );
  revalidatePath("/admin/programmes");
  revalidatePath("/");
}

export async function deleteProgramme(formData: FormData) {
  const sb = await serviceOrFail("programmes.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("programmes").delete().eq("id", id), "delete programmes");
  revalidatePath("/admin/programmes");
  revalidatePath("/");
}

// ---------- media (staff) ----------
export async function upsertMedia(formData: FormData) {
  const sb = await serviceOrFail("media.edit");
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
  await must(
    id ? sb.from("media").update(row).eq("id", id) : sb.from("media").insert(row),
    "save media"
  );
  revalidatePath("/admin/media");
}

export async function deleteMedia(formData: FormData) {
  const sb = await serviceOrFail("media.delete");
  const id = idOf(formData);
  if (id) await must(sb.from("media").delete().eq("id", id), "delete media");
  revalidatePath("/admin/media");
}

// ---------- donations (admin) ----------
export async function recordDonation(formData: FormData) {
  const sb = await serviceOrFail("donations.manage");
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
  await must(
    id ? sb.from("donations").update(row).eq("id", id) : sb.from("donations").insert(row),
    "save donations"
  );
  revalidatePath("/admin/donations");
}

export async function deleteDonation(formData: FormData) {
  const sb = await serviceOrFail("donations.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("donations").delete().eq("id", id), "delete donations");
  revalidatePath("/admin/donations");
}

// ---------- payment methods (admin) ----------
export async function upsertPaymentMethod(formData: FormData) {
  const sb = await serviceOrFail("payments.manage");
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
  await must(
    id ? sb.from("payment_methods").update(row).eq("id", id) : sb.from("payment_methods").insert(row),
    "save payment_methods"
  );
  revalidatePath("/admin/payments");
  revalidatePath("/donate");
}

export async function deletePaymentMethod(formData: FormData) {
  const sb = await serviceOrFail("payments.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("payment_methods").delete().eq("id", id), "delete payment_methods");
  revalidatePath("/admin/payments");
  revalidatePath("/donate");
}

// ---------- site settings (admin) ----------
export async function upsertSetting(formData: FormData) {
  const sb = await serviceOrFail("site.pages.manage");
  const key = str(formData, "key");
  if (!key) return;
  if (isManagedSiteSetting(key)) {
    throw new Error("This setting has a dedicated validated editor and cannot be changed here");
  }
  await must(
    sb.from("site_settings").upsert(
      {
        key,
        value: str(formData, "value"),
        description: str(formData, "description"),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    ),
    "save site setting"
  );
  revalidatePath("/admin/settings");
  revalidatePath("/donate");
}

export async function deleteSetting(formData: FormData) {
  const sb = await serviceOrFail("site.pages.manage");
  const key = str(formData, "key");
  if (isManagedSiteSetting(key)) {
    throw new Error("This setting has a dedicated validated editor and cannot be deleted here");
  }
  if (key) await must(sb.from("site_settings").delete().eq("key", key), "delete site setting");
  revalidatePath("/admin/settings");
  revalidatePath("/donate");
}

// Giving settings shown on /donate — stored as site_settings keys; blank
// fields fall back to the built-in defaults in src/lib/site.ts.
export async function upsertGivingSettings(formData: FormData) {
  const sb = await serviceOrFail("payments.manage");
  const now = new Date().toISOString();
  await must(
    sb.from("site_settings").upsert(
      GIVING_SETTING_KEYS.map((key) => ({
        key,
        value: str(formData, key),
        description: "Giving / donate page",
        updated_at: now,
      })),
      { onConflict: "key" }
    ),
    "save giving settings"
  );
  revalidatePath("/admin/payments");
  revalidatePath("/donate");
}

export async function updateEnquiry(formData: FormData) {
  const sb = await serviceOrFail("enquiries.resolve");
  const id = str(formData, "id");
  if (!id) return;
  const requested = str(formData, "status");
  const status = ["new", "read", "assigned", "resolved", "archived"].includes(requested)
    ? requested
    : "read";
  const assignedTo = str(formData, "assigned_to");
  if (assignedTo && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assignedTo)) {
    throw new Error("update enquiry: choose a valid staff assignee");
  }
  if (status === "assigned" && !assignedTo) {
    throw new Error("update enquiry: choose the staff member this enquiry is assigned to");
  }
  const now = new Date().toISOString();
  await must(
    sb
      .from("enquiries")
      .update({
        status,
        assigned_to: assignedTo || null,
        resolution_notes: str(formData, "resolution_notes"),
        read_at: status === "new" ? null : now,
        resolved_at: status === "resolved" ? now : null,
        updated_at: now,
      })
      .eq("id", id),
    "update enquiry",
    {
      entityId: id,
      metadata: {
        status,
        assigned_to: assignedTo || null,
      },
    }
  );
  revalidatePath("/admin/enquiries");
}

// ---------- in-app mail (admin) ----------
export async function sendMailAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  if (!(await adminHasPermission("mail.send"))) return { ok: false, error: "You don't have permission to send mail." };
  if (!smtpConfigured()) return { ok: false, error: "SMTP is not configured yet." };
  const to = str(formData, "to");
  const subject = str(formData, "subject");
  const text = str(formData, "body");
  if (!to || !subject || !text) return { ok: false, error: "Fill in the recipient, subject and message." };
  const esc = (s: string) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  try {
    await sendMail({
      to,
      subject,
      text,
      html: `<p style="white-space:pre-wrap">${esc(text)}</p>`,
    });
  } catch {
    return { ok: false, error: "The email could not be sent. Check the recipient and try again." };
  }
  await logAdminAction({
    action: "send",
    entity: "mail",
    summary: subject,
    metadata: { to },
  });
  revalidatePath("/admin/mail");
  return { ok: true };
}

// ---------- leaders (super admin only — public-facing team roster) ----------
export async function upsertLeader(formData: FormData) {
  const sb = await serviceOrFail("leaders.manage");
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
  await must(
    id ? sb.from("leaders").update(row).eq("id", id) : sb.from("leaders").insert(row),
    "save leaders"
  );
  revalidatePath("/admin/leaders");
  revalidatePath("/about");
}

export async function deleteLeader(formData: FormData) {
  const sb = await serviceOrFail("leaders.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("leaders").delete().eq("id", id), "delete leaders");
  revalidatePath("/admin/leaders");
  revalidatePath("/about");
}

// ---------- departments (super admin only — public-facing staff positions) ----------
// Stored as JSON in site_settings; seeded from src/lib/site.ts defaults until
// the first save.
async function readDepartmentRows(sb: ReturnType<typeof createServiceSupabase>) {
  const { data } = await sb
    .from("site_settings")
    .select("value")
    .eq("key", DEPARTMENTS_SETTINGS_KEY)
    .maybeSingle();
  const rows = parseDepartments(data?.value as string | undefined);
  return rows.length ? rows : DEFAULT_DEPARTMENTS;
}


async function writeDepartmentRows(
  sb: ReturnType<typeof createServiceSupabase>,
  rows: Department[]
) {
  await must(
    sb.from("site_settings").upsert(
      {
        key: DEPARTMENTS_SETTINGS_KEY,
        value: JSON.stringify(rows),
        description: "Ministry departments — head & deputy assignments",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    ),
    "save departments"
  );
  revalidatePath("/admin/departments");
  revalidatePath("/departments");
  revalidatePath("/about");
  revalidatePath("/healing");
}

export async function upsertDepartment(formData: FormData) {
  const sb = await serviceOrFail("leaders.manage");
  const name = str(formData, "name");
  if (!name) return;
  const rows = await readDepartmentRows(sb);
  const id = str(formData, "id") || `d${Date.now().toString(36)}`;
  const row: Department = {
    id,
    name,
    head: str(formData, "head"),
    deputy: str(formData, "deputy"),
    sort: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
  };
  const idx = rows.findIndex((d) => d.id === id);
  if (idx >= 0) rows[idx] = row;
  else if (rows.length < MAX_DEPARTMENTS) rows.push(row);
  else return;
  rows.sort((a, b) => a.sort - b.sort);
  await writeDepartmentRows(sb, rows);
}

export async function deleteDepartment(formData: FormData) {
  const sb = await serviceOrFail("leaders.manage");
  const id = str(formData, "id");
  if (!id) return;
  const rows = (await readDepartmentRows(sb)).filter((d) => d.id !== id);
  await writeDepartmentRows(sb, rows);
}

// ---------- devotions (staff) ----------
export async function upsertDevotion(formData: FormData) {
  const sb = await serviceOrFail("devotions.manage");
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
  await must(
    id ? sb.from("devotions").update(row).eq("id", id) : sb.from("devotions").insert(row),
    "save devotions"
  );
  revalidatePath("/admin/devotions");
  revalidatePath("/devotions");
}

export async function deleteDevotion(formData: FormData) {
  const sb = await serviceOrFail("devotions.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("devotions").delete().eq("id", id), "delete devotions");
  revalidatePath("/admin/devotions");
  revalidatePath("/devotions");
}

// ---------- power hours (staff) ----------
export async function upsertPowerHour(formData: FormData) {
  const sb = await serviceOrFail("power_hours.manage");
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
  await must(
    id ? sb.from("power_hours").update(row).eq("id", id) : sb.from("power_hours").insert(row),
    "save power_hours"
  );
  revalidatePath("/admin/power-hours");
  revalidatePath("/power-hour");
}

export async function deletePowerHour(formData: FormData) {
  const sb = await serviceOrFail("power_hours.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("power_hours").delete().eq("id", id), "delete power_hours");
  revalidatePath("/admin/power-hours");
  revalidatePath("/power-hour");
}

// ---------- prayer points (admin) ----------
export async function upsertPrayerPoint(formData: FormData) {
  const sb = await serviceOrFail("prayer_points.manage");
  const title = str(formData, "title");
  if (!title) return;
  const row = {
    title,
    points: str(formData, "points"),
    sort_order: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
  };
  const id = idOf(formData);
  await must(
    id ? sb.from("prayer_points").update(row).eq("id", id) : sb.from("prayer_points").insert(row),
    "save prayer_points"
  );
  revalidatePath("/admin/healing");
  revalidatePath("/healing");
}

export async function deletePrayerPoint(formData: FormData) {
  const sb = await serviceOrFail("prayer_points.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("prayer_points").delete().eq("id", id), "delete prayer_points");
  revalidatePath("/admin/healing");
  revalidatePath("/healing");
}

// ---------- prayer requests (admin) ----------
export async function updatePrayerRequest(formData: FormData) {
  const sb = await serviceOrFail("healing.manage");
  const id = idOf(formData);
  if (!id) return;
  const status = str(formData, "status");
  await must(
    sb
      .from("prayer_requests")
      .update({ status: ["new", "praying", "answered"].includes(status) ? status : "new" })
      .eq("id", id),
    "update prayer request"
  );
  revalidatePath("/admin/healing");
}

export async function deletePrayerRequest(formData: FormData) {
  const sb = await serviceOrFail("healing.manage");
  const id = idOf(formData);
  if (id) await must(sb.from("prayer_requests").delete().eq("id", id), "delete prayer_requests");
  revalidatePath("/admin/healing");
}

// ---------- homepage hero slider (staff) — JSON in site_settings ----------
export async function upsertHeroSlide(formData: FormData) {
  const sb = await serviceOrFail("hero.manage");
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
  await must(
    sb.from("site_settings").upsert(
      {
        key: HERO_SETTINGS_KEY,
        value: JSON.stringify(slides),
        description: "Homepage hero slider (up to 10 slides)",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    ),
    "save hero slides"
  );
  revalidatePath("/admin/hero");
  revalidatePath("/");
}

export async function deleteHeroSlide(formData: FormData) {
  const sb = await serviceOrFail("hero.manage");
  const id = str(formData, "id");
  if (!id) return;
  const { data } = await sb
    .from("site_settings")
    .select("value")
    .eq("key", HERO_SETTINGS_KEY)
    .maybeSingle();
  const slides = parseHeroSlides(data?.value as string | undefined).filter((s) => s.id !== id);
  await must(
    sb.from("site_settings").upsert(
      {
        key: HERO_SETTINGS_KEY,
        value: JSON.stringify(slides),
        description: "Homepage hero slider (up to 10 slides)",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    ),
    "save hero slides"
  );
  revalidatePath("/admin/hero");
  revalidatePath("/");
}
