"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAdminAction } from "@/lib/admin-service";
import { adminRole, roleAtLeast, type AdminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

async function serviceOrFail(min: AdminRole = "admin") {
  const role = await adminRole();
  if (!roleAtLeast(role, min)) throw new Error("Unauthorised");
  if (!serviceConfigured()) throw new Error("Supabase service key not configured");
  return createServiceSupabase();
}

type WriteResult = { error: { message: string } | null };

async function must(query: unknown, label: string) {
  const { error } = await (query as Promise<WriteResult>);
  if (error) throw new Error(`${label}: ${error.message}`);
}

const idOf = (formData: FormData) => Number(formData.get("id")) || null;

export async function upsertAnnouncement(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const row = {
    title,
    body: String(formData.get("body") ?? "").trim(),
  };
  const id = idOf(formData);
  await must(
    id ? sb.from("announcements").update(row).eq("id", id) : sb.from("announcements").insert(row),
    id ? "update announcement" : "create announcement"
  );
  await logAdminAction({
    action: id ? "update" : "create",
    entity: "announcements",
    entityId: id,
    summary: title,
  });
  revalidatePath("/admin/announcements");
  revalidatePath("/portal");
}

export async function createAnnouncement(formData: FormData) {
  return upsertAnnouncement(formData);
}

export async function deleteAnnouncement(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) {
    await must(sb.from("announcements").delete().eq("id", id), "delete announcement");
    await logAdminAction({ action: "delete", entity: "announcements", entityId: id });
  }
  revalidatePath("/admin/announcements");
  revalidatePath("/portal");
}

export async function recordGiving(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const amount = Number(formData.get("amount"));
  const memberId = String(formData.get("member_id") ?? "");
  if (!memberId || !Number.isFinite(amount) || amount <= 0) return;
  await must(
    sb.from("giving").insert({
      member_id: memberId,
      amount,
      method: String(formData.get("method") ?? "cash"),
      note: String(formData.get("note") ?? "").trim(),
      given_at: String(formData.get("given_at") ?? "") || new Date().toISOString().slice(0, 10),
    }),
    "record giving"
  );
  await logAdminAction({
    action: "create",
    entity: "giving",
    summary: "Member giving record",
    metadata: { member_id: memberId, amount },
  });
  revalidatePath("/admin/giving");
}

export async function deleteGiving(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) {
    await must(sb.from("giving").delete().eq("id", id), "delete giving");
    await logAdminAction({ action: "delete", entity: "giving", entityId: id });
  }
  revalidatePath("/admin/giving");
}

export async function upsertSermon(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const row = {
    title,
    preacher: String(formData.get("preacher") ?? "").trim(),
    sermon_date: String(formData.get("sermon_date") ?? "") || new Date().toISOString().slice(0, 10),
    media_url: String(formData.get("media_url") ?? "").trim(),
    notes: String(formData.get("notes") ?? "").trim(),
  };
  const id = idOf(formData);
  await must(
    id ? sb.from("sermons").update(row).eq("id", id) : sb.from("sermons").insert(row),
    id ? "update sermon" : "create sermon"
  );
  await logAdminAction({
    action: id ? "update" : "create",
    entity: "sermons",
    entityId: id,
    summary: title,
  });
  revalidatePath("/admin/sermons");
  revalidatePath("/portal/sermons");
}

export async function createSermon(formData: FormData) {
  return upsertSermon(formData);
}

export async function deleteSermon(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) {
    await must(sb.from("sermons").delete().eq("id", id), "delete sermon");
    await logAdminAction({ action: "delete", entity: "sermons", entityId: id });
  }
  revalidatePath("/admin/sermons");
  revalidatePath("/portal/sermons");
}

/** Set a member's portal role; keeps is_admin in sync for v1 compatibility.
 *  super_admin only — role assignment controls who can manage money, people and
 *  content, so it sits with protected super admins. A super_admin row itself is
 *  never assignable or removable here — it's protected in the DB too. */
export async function setMemberRole(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!id || !["member", "editor", "admin"].includes(role)) return;
  await must(
    sb
      .from("profiles")
      .update({ role, is_admin: role === "admin" })
      .eq("id", id)
      .neq("role", "super_admin"),
    "set member role"
  );
  await logAdminAction({
    action: "set_role",
    entity: "profiles",
    entityId: id,
    metadata: { role },
  });
  revalidatePath("/admin/members");
}

/* ---------- staff management ---------- */

const STAFF_ROLES = ["editor", "admin"] as const;

function staffUrl(key: "msg" | "err", text: string) {
  return `/admin/staff?${key}=${encodeURIComponent(text)}`;
}

type ServiceClient = ReturnType<typeof createServiceSupabase>;

async function staffTarget(sb: ServiceClient, id: string) {
  const { data } = await sb.from("profiles").select("role,full_name").eq("id", id).maybeSingle();
  if (!data) redirect(staffUrl("err", "Account not found."));
  if (data.role === "super_admin") redirect(staffUrl("err", "The super admin account cannot be modified."));
  return data;
}

function refreshStaff() {
  revalidatePath("/admin/staff");
  revalidatePath("/admin/members");
}

/** Create a staff login (Supabase auth user) and give it a staff role. */
export async function createStaff(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const name = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "editor");
  if (!name || !email.includes("@") || password.length < 8 || !(STAFF_ROLES as readonly string[]).includes(role)) {
    redirect(staffUrl("err", "Name, a valid email and an 8+ character password are required."));
  }
  const { data, error } = await sb.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
    app_metadata: { must_change_password: true },
  });
  if (error || !data.user) {
    redirect(staffUrl("err", error?.message ?? "Could not create the account."));
  }
  const uid = data.user!.id;
  const { error: profileError } = await sb.from("profiles").upsert({
    id: uid,
    email,
    full_name: name,
    phone,
    role,
    is_admin: role === "admin",
  });
  if (profileError) {
    await sb.auth.admin.deleteUser(uid);
    redirect(staffUrl("err", profileError.message));
  }
  await logAdminAction({
    action: "create_staff",
    entity: "profiles",
    entityId: uid,
    summary: name,
    metadata: { role, email },
  });
  refreshStaff();
  redirect(staffUrl("msg", `Staff account created for ${name}.`));
}

/** Edit a staff member's profile fields + role. */
export async function updateStaff(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const role = String(formData.get("role") ?? "");
  if (!id || !name || !(STAFF_ROLES as readonly string[]).includes(role)) {
    redirect(staffUrl("err", "Name and a valid role are required."));
  }
  await staffTarget(sb, id);
  await must(
    sb
      .from("profiles")
      .update({ full_name: name, phone, role, is_admin: role === "admin" })
      .eq("id", id),
    "update staff"
  );
  await logAdminAction({
    action: "update_staff",
    entity: "profiles",
    entityId: id,
    summary: name,
    metadata: { role },
  });
  refreshStaff();
  redirect(staffUrl("msg", "Staff member updated."));
}

/** Suspend (ban) or reactivate a staff login. */
export async function setStaffSuspended(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const id = String(formData.get("id") ?? "");
  const suspend = String(formData.get("suspend")) === "1";
  if (!id) return;
  const target = await staffTarget(sb, id);
  const { error } = await sb.auth.admin.updateUserById(id, {
    ban_duration: suspend ? "876000h" : "none",
  });
  if (error) redirect(staffUrl("err", error.message));
  await logAdminAction({
    action: suspend ? "suspend_staff" : "reactivate_staff",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
  });
  refreshStaff();
  redirect(staffUrl("msg", `${target.full_name || "Account"} ${suspend ? "suspended" : "reactivated"}.`));
}

/** Set a new password for a staff login. */
export async function resetStaffPassword(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!id) return;
  if (password.length < 8) redirect(staffUrl("err", "Password must be at least 8 characters."));
  const target = await staffTarget(sb, id);
  const { data: existing, error: lookupError } = await sb.auth.admin.getUserById(id);
  if (lookupError || !existing.user) redirect(staffUrl("err", lookupError?.message ?? "Account not found."));
  const userMetadata = { ...(existing.user.user_metadata ?? {}) };
  userMetadata.must_change_password = null;
  const { error } = await sb.auth.admin.updateUserById(id, {
    password,
    user_metadata: userMetadata,
    app_metadata: {
      ...(existing.user.app_metadata ?? {}),
      must_change_password: true,
    },
  });
  if (error) redirect(staffUrl("err", error.message));
  await logAdminAction({
    action: "reset_staff_password",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
  });
  refreshStaff();
  redirect(staffUrl("msg", `Password reset for ${target.full_name || "account"}. They must change it on next sign-in.`));
}

/** Remove staff access but keep the member account (demote to member). */
export async function demoteStaff(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const target = await staffTarget(sb, id);
  await must(sb.from("profiles").update({ role: "member", is_admin: false }).eq("id", id), "demote staff");
  await logAdminAction({
    action: "demote_staff",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
  });
  refreshStaff();
  redirect(staffUrl("msg", `${target.full_name || "Account"} is no longer staff.`));
}

/** Permanently delete the staff account (auth user + profile). */
export async function deleteStaff(formData: FormData) {
  const sb = await serviceOrFail("super_admin");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const target = await staffTarget(sb, id);
  const { error } = await sb.auth.admin.deleteUser(id);
  if (error) redirect(staffUrl("err", error.message));
  await logAdminAction({
    action: "delete_staff",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
  });
  refreshStaff();
  redirect(staffUrl("msg", `${target.full_name || "Account"} deleted.`));
}
