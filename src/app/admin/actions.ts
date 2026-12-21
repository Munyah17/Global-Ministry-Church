"use server";

import { revalidatePath } from "next/cache";
import { adminRole, roleAtLeast, type AdminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

async function serviceOrFail(min: AdminRole = "admin") {
  const role = await adminRole();
  if (!roleAtLeast(role, min)) throw new Error("Unauthorised");
  if (!serviceConfigured()) throw new Error("Supabase service key not configured");
  return createServiceSupabase();
}

export async function createAnnouncement(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  await sb.from("announcements").insert({
    title,
    body: String(formData.get("body") ?? "").trim(),
  });
  revalidatePath("/admin/announcements");
}

export async function deleteAnnouncement(formData: FormData) {
  const sb = await serviceOrFail("editor");
  await sb.from("announcements").delete().eq("id", Number(formData.get("id")));
  revalidatePath("/admin/announcements");
}

export async function recordGiving(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const amount = Number(formData.get("amount"));
  const memberId = String(formData.get("member_id") ?? "");
  if (!memberId || !Number.isFinite(amount) || amount <= 0) return;
  await sb.from("giving").insert({
    member_id: memberId,
    amount,
    method: String(formData.get("method") ?? "cash"),
    note: String(formData.get("note") ?? "").trim(),
    given_at: String(formData.get("given_at") ?? "") || new Date().toISOString().slice(0, 10),
  });
  revalidatePath("/admin/giving");
}

export async function deleteGiving(formData: FormData) {
  const sb = await serviceOrFail("admin");
  await sb.from("giving").delete().eq("id", Number(formData.get("id")));
  revalidatePath("/admin/giving");
}

export async function createSermon(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  await sb.from("sermons").insert({
    title,
    preacher: String(formData.get("preacher") ?? "").trim(),
    sermon_date: String(formData.get("sermon_date") ?? "") || new Date().toISOString().slice(0, 10),
    media_url: String(formData.get("media_url") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  });
  revalidatePath("/admin/sermons");
}

export async function deleteSermon(formData: FormData) {
  const sb = await serviceOrFail("editor");
  await sb.from("sermons").delete().eq("id", Number(formData.get("id")));
  revalidatePath("/admin/sermons");
}

/** Set a member's portal role; keeps is_admin in sync for v1 compatibility.
 *  super_admin is never assignable or removable here — it's protected in the DB too. */
export async function setMemberRole(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!id || !["member", "editor", "admin"].includes(role)) return;
  await sb
    .from("profiles")
    .update({ role, is_admin: role === "admin" })
    .eq("id", id)
    .neq("role", "super_admin");
  revalidatePath("/admin/members");
}
