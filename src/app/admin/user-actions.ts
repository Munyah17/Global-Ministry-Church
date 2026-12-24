"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminPermission } from "@/lib/admin-access";
import { logAdminAction } from "@/lib/admin-service";
import { ALL_PERMISSIONS, isUserRole, type Permission } from "@/lib/rbac";

type WriteResult = { error: { message: string } | null };

type ProfileTarget = {
  id: string;
  role?: string | null;
  full_name?: string | null;
  email?: string | null;
};

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optionalDate = (value: string) => value || null;
const validPermissions = new Set<string>(ALL_PERMISSIONS);

function usersUrl(key: "msg" | "err", text: string, id?: string) {
  const params = new URLSearchParams({ [key]: text });
  if (id) params.set("edit", id);
  return `/admin/users?${params.toString()}`;
}

async function must(query: unknown, label: string) {
  const { error } = await (query as Promise<WriteResult>);
  if (error) throw new Error(`${label}: ${error.message}`);
}

function refreshUsers() {
  revalidatePath("/admin/users");
  revalidatePath("/admin/staff");
  revalidatePath("/admin/members");
}

function protectedTarget(target: ProfileTarget | null) {
  return target?.role === "super_admin";
}

async function getTarget(sb: ReturnType<typeof import("@/lib/supabase").createServiceSupabase>, id: string) {
  if (!uuidRe.test(id)) redirect(usersUrl("err", "Choose a valid user."));
  const { data, error } = await sb
    .from("profiles")
    .select("id, role, full_name, email")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) redirect(usersUrl("err", "User account not found."));
  return data as ProfileTarget;
}

function validateStatus(value: string, allowed: string[], fallback: string) {
  return allowed.includes(value) ? value : fallback;
}

function profilePayload(fd: FormData) {
  return {
    full_name: str(fd, "full_name"),
    email: str(fd, "email").toLowerCase(),
    username: str(fd, "username") || null,
    phone: str(fd, "phone"),
    job_title: str(fd, "job_title"),
    department: str(fd, "department"),
    date_of_birth: optionalDate(str(fd, "date_of_birth")),
    gender: str(fd, "gender"),
    marital_status: str(fd, "marital_status"),
    occupation: str(fd, "occupation"),
    address_line1: str(fd, "address_line1"),
    address_line2: str(fd, "address_line2"),
    city: str(fd, "city"),
    province: str(fd, "province"),
    country: str(fd, "country"),
    emergency_contact_name: str(fd, "emergency_contact_name"),
    emergency_contact_phone: str(fd, "emergency_contact_phone"),
    membership_status: validateStatus(str(fd, "membership_status"), ["visitor", "member", "partner", "volunteer", "staff", "inactive"], "member"),
    admin_notes: str(fd, "admin_notes"),
    updated_at: new Date().toISOString(),
  };
}

export async function createUserAccount(formData: FormData) {
  const { sb } = await requireAdminPermission("users.create");
  const details = profilePayload(formData);
  const password = str(formData, "password");
  const role = str(formData, "role") || "member";
  if (!details.full_name || !details.email.includes("@") || password.length < 8 || !isUserRole(role) || role === "super_admin") {
    redirect(usersUrl("err", "Name, valid email, valid non-super-admin role and an 8+ character password are required."));
  }

  const { data, error } = await sb.auth.admin.createUser({
    email: details.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: details.full_name },
    app_metadata: { must_change_password: true },
  });
  if (error || !data.user) {
    redirect(usersUrl("err", error?.message ?? "Could not create the user account."));
  }

  const userId = data.user.id;
  const { error: profileError } = await sb.from("profiles").upsert({
    id: userId,
    ...details,
    role,
    is_admin: role === "admin",
    account_status: "active",
    kyc_status: validateStatus(str(formData, "kyc_status"), ["unsubmitted", "pending", "verified", "rejected"], "unsubmitted"),
  });
  if (profileError) {
    await sb.auth.admin.deleteUser(userId);
    redirect(usersUrl("err", profileError.message));
  }

  await logAdminAction({
    action: "create_user",
    entity: "profiles",
    entityId: userId,
    summary: details.full_name,
    metadata: { email: details.email, role },
  });
  refreshUsers();
  redirect(usersUrl("msg", `User account created for ${details.full_name}. They must change the temporary password on first sign-in.`));
}

export async function updateUserAccount(formData: FormData) {
  const { sb } = await requireAdminPermission("users.edit");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  const details = profilePayload(formData);
  if (!details.full_name || !details.email.includes("@")) {
    redirect(usersUrl("err", "Full name and a valid email are required.", id));
  }

  if (details.email !== (target.email ?? "").toLowerCase()) {
    const { error: authError } = await sb.auth.admin.updateUserById(id, {
      email: details.email,
      user_metadata: { full_name: details.full_name },
    });
    if (authError) redirect(usersUrl("err", authError.message, id));
  } else {
    await sb.auth.admin.updateUserById(id, { user_metadata: { full_name: details.full_name } });
  }

  try {
    await must(sb.from("profiles").update(details).eq("id", id), "update user profile");
  } catch (error) {
    redirect(usersUrl("err", error instanceof Error ? error.message : "Could not update the user.", id));
  }

  await logAdminAction({
    action: "update_user_details",
    entity: "profiles",
    entityId: id,
    summary: details.full_name,
    metadata: { protected_role: protectedTarget(target) },
  });
  refreshUsers();
  redirect(usersUrl("msg", "User details updated.", id));
}

export async function updateUserRole(formData: FormData) {
  const { sb } = await requireAdminPermission("users.roles.assign");
  const id = str(formData, "id");
  const role = str(formData, "role");
  const target = await getTarget(sb, id);
  if (!isUserRole(role) || role === "super_admin") {
    redirect(usersUrl("err", "Choose a valid role. Super admin seats remain SQL-protected.", id));
  }
  if (protectedTarget(target)) {
    redirect(usersUrl("err", "The protected super admin role cannot be changed here.", id));
  }
  try {
    await must(
      sb.from("profiles").update({ role, is_admin: role === "admin", updated_at: new Date().toISOString() }).eq("id", id),
      "assign user role"
    );
  } catch (error) {
    redirect(usersUrl("err", error instanceof Error ? error.message : "Could not assign the role.", id));
  }
  await logAdminAction({
    action: "assign_user_role",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
    metadata: { from: target.role, to: role },
  });
  refreshUsers();
  redirect(usersUrl("msg", `Role changed to ${role.replaceAll("_", " ")}.`, id));
}

export async function setUserSuspended(formData: FormData) {
  const suspend = str(formData, "suspend") === "1";
  const { sb, session } = await requireAdminPermission(suspend ? "users.suspend" : "users.activate");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  if (protectedTarget(target)) redirect(usersUrl("err", "The protected super admin account cannot be suspended.", id));
  if (session.subject === id) redirect(usersUrl("err", "You cannot suspend your own account.", id));

  const { error } = await sb.auth.admin.updateUserById(id, {
    ban_duration: suspend ? "876000h" : "none",
  });
  if (error) redirect(usersUrl("err", error.message, id));
  try {
    await must(
      sb.from("profiles").update({
        account_status: suspend ? "suspended" : "active",
        updated_at: new Date().toISOString(),
      }).eq("id", id),
      suspend ? "suspend user profile" : "activate user profile"
    );
  } catch (profileError) {
    redirect(usersUrl("err", profileError instanceof Error ? profileError.message : "Could not update account status.", id));
  }

  await logAdminAction({
    action: suspend ? "suspend_user" : "activate_user",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
  });
  refreshUsers();
  redirect(usersUrl("msg", `${target.full_name || "User"} ${suspend ? "suspended" : "activated"}.`, id));
}

export async function deleteUserAccount(formData: FormData) {
  const { sb, session } = await requireAdminPermission("users.delete");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  if (protectedTarget(target)) redirect(usersUrl("err", "The protected super admin account cannot be deleted.", id));
  if (session.subject === id) redirect(usersUrl("err", "You cannot delete your own account.", id));

  const { error } = await sb.auth.admin.deleteUser(id);
  if (error) redirect(usersUrl("err", error.message, id));
  await logAdminAction({
    action: "delete_user",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
    metadata: { email: target.email },
  });
  refreshUsers();
  redirect(usersUrl("msg", `${target.full_name || "User"} deleted.`));
}

export async function resetUserPassword(formData: FormData) {
  const { sb } = await requireAdminPermission("users.password.reset");
  const id = str(formData, "id");
  const password = str(formData, "password");
  const target = await getTarget(sb, id);
  if (password.length < 8) redirect(usersUrl("err", "Password must be at least 8 characters.", id));

  const { data: existing, error: lookupError } = await sb.auth.admin.getUserById(id);
  if (lookupError || !existing.user) redirect(usersUrl("err", lookupError?.message ?? "Account not found.", id));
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
  if (error) redirect(usersUrl("err", error.message, id));

  await logAdminAction({
    action: "reset_user_password",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
  });
  refreshUsers();
  redirect(usersUrl("msg", `Password reset for ${target.full_name || "user"}. They must change it on next sign-in.`, id));
}

export async function delegateUser(formData: FormData) {
  const { sb } = await requireAdminPermission("users.delegate");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  const delegatedTo = str(formData, "delegated_to");
  const note = str(formData, "delegation_note");
  const expires = str(formData, "access_expires_at");
  if (delegatedTo && !uuidRe.test(delegatedTo)) redirect(usersUrl("err", "Choose a valid delegated owner.", id));
  if (delegatedTo === id) redirect(usersUrl("err", "A user cannot be delegated to themselves.", id));
  if (delegatedTo) {
    const owner = await getTarget(sb, delegatedTo);
    if (!owner.role || owner.role === "member") redirect(usersUrl("err", "Delegated owners must have a staff role.", id));
  }
  if (expires && Number.isNaN(new Date(expires).getTime())) redirect(usersUrl("err", "Choose a valid access expiry date.", id));

  try {
    await must(
      sb.from("profiles").update({
        delegated_to: delegatedTo || null,
        delegation_note: note,
        access_expires_at: expires ? new Date(expires).toISOString() : null,
        updated_at: new Date().toISOString(),
      }).eq("id", id),
      "delegate user"
    );
  } catch (error) {
    redirect(usersUrl("err", error instanceof Error ? error.message : "Could not save delegation.", id));
  }

  await logAdminAction({
    action: "delegate_user",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
    metadata: { delegated_to: delegatedTo || null, access_expires_at: expires || null },
  });
  refreshUsers();
  redirect(usersUrl("msg", "Delegation and access expiry updated.", id));
}

export async function updateUserKyc(formData: FormData) {
  const { sb, session } = await requireAdminPermission("users.kyc.manage");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  const status = validateStatus(str(formData, "kyc_status"), ["unsubmitted", "pending", "verified", "rejected"], "unsubmitted");
  const now = new Date().toISOString();
  const payload = {
    kyc_status: status,
    kyc_id_type: str(formData, "kyc_id_type"),
    kyc_reference: str(formData, "kyc_reference"),
    kyc_notes: str(formData, "kyc_notes"),
    kyc_submitted_at: status === "pending" || status === "verified" ? now : null,
    kyc_verified_at: status === "verified" ? now : null,
    kyc_verified_by: status === "verified" && uuidRe.test(session.subject) ? session.subject : null,
    updated_at: now,
  };

  try {
    await must(sb.from("profiles").update(payload).eq("id", id), "update KYC");
  } catch (error) {
    redirect(usersUrl("err", error instanceof Error ? error.message : "Could not update KYC.", id));
  }
  await logAdminAction({
    action: "update_user_kyc",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
    metadata: { kyc_status: status },
  });
  refreshUsers();
  redirect(usersUrl("msg", `KYC status updated to ${status}.`, id));
}

export async function updateUserStatus(formData: FormData) {
  const { sb, session } = await requireAdminPermission("users.status.manage");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  const accountStatus = validateStatus(str(formData, "account_status"), ["active", "suspended", "deactivated"], "active");
  const membershipStatus = validateStatus(str(formData, "membership_status"), ["visitor", "member", "partner", "volunteer", "staff", "inactive"], "member");
  if (protectedTarget(target) && accountStatus !== "active") {
    redirect(usersUrl("err", "The protected super admin account must remain active.", id));
  }
  if (session.subject === id && accountStatus !== "active") {
    redirect(usersUrl("err", "You cannot suspend or deactivate your own account.", id));
  }

  const { error: authError } = await sb.auth.admin.updateUserById(id, {
    ban_duration: accountStatus === "active" ? "none" : "876000h",
  });
  if (authError) redirect(usersUrl("err", authError.message, id));

  try {
    await must(
      sb.from("profiles").update({
        account_status: accountStatus,
        membership_status: membershipStatus,
        updated_at: new Date().toISOString(),
      }).eq("id", id),
      "update user status"
    );
  } catch (error) {
    redirect(usersUrl("err", error instanceof Error ? error.message : "Could not update status.", id));
  }
  await logAdminAction({
    action: "update_user_status",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
    metadata: { account_status: accountStatus, membership_status: membershipStatus },
  });
  refreshUsers();
  redirect(usersUrl("msg", "Profile status updated.", id));
}

export async function recordAccessReview(formData: FormData) {
  const { sb } = await requireAdminPermission("access.review.manage");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  const notes = str(formData, "access_review_notes");
  const now = new Date().toISOString();
  try {
    await must(
      sb.from("profiles").update({
        access_reviewed_at: now,
        access_review_notes: notes,
        updated_at: now,
      }).eq("id", id),
      "record access review"
    );
  } catch (error) {
    redirect(usersUrl("err", error instanceof Error ? error.message : "Could not record the review.", id));
  }
  await logAdminAction({
    action: "record_access_review",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
  });
  refreshUsers();
  redirect(usersUrl("msg", "Access review recorded.", id));
}

export async function updateUserPermissions(formData: FormData) {
  const { sb, session } = await requireAdminPermission("users.permissions.manage");
  const id = str(formData, "id");
  const target = await getTarget(sb, id);
  if (protectedTarget(target)) {
    redirect(usersUrl("err", "The protected super admin always retains full access.", id));
  }

  const grants = new Set(formData.getAll("grant").map(String).filter((key) => validPermissions.has(key)));
  const revokes = new Set(formData.getAll("revoke").map(String).filter((key) => validPermissions.has(key)));
  for (const permission of revokes) grants.delete(permission);
  const expiresRaw = str(formData, "expires_at");
  if (expiresRaw && Number.isNaN(new Date(expiresRaw).getTime())) redirect(usersUrl("err", "Choose a valid override expiry date.", id));
  const expiresAt = expiresRaw ? new Date(expiresRaw).toISOString() : null;
  const reason = str(formData, "permission_reason");
  const now = new Date().toISOString();
  const desired = new Map<string, "grant" | "revoke">();
  for (const permission of grants) desired.set(permission, "grant");
  for (const permission of revokes) desired.set(permission, "revoke");

  try {
    if (desired.size) {
      const rows = [...desired.entries()].map(([permission, effect]) => ({
        user_id: id,
        permission,
        effect,
        reason,
        granted_by: uuidRe.test(session.subject) ? session.subject : null,
        expires_at: expiresAt,
        updated_at: now,
      }));
      await must(
        sb.from("user_permission_overrides").upsert(rows, { onConflict: "user_id,permission" }),
        "save permission overrides"
      );
    }

    const { data: existing, error: readError } = await sb
      .from("user_permission_overrides")
      .select("permission")
      .eq("user_id", id);
    if (readError) throw new Error(readError.message);
    const stale = (existing ?? [])
      .map((row) => row.permission)
      .filter((permission) => !desired.has(permission));
    if (stale.length) {
      await must(
        sb.from("user_permission_overrides").delete().eq("user_id", id).in("permission", stale),
        "remove stale permission overrides"
      );
    }
  } catch (error) {
    redirect(usersUrl("err", error instanceof Error ? error.message : "Could not save permissions.", id));
  }

  await logAdminAction({
    action: "update_user_permissions",
    entity: "profiles",
    entityId: id,
    summary: target.full_name ?? "",
    metadata: {
      grants: grants.size,
      revokes: revokes.size,
      expires_at: expiresAt,
      permissions: [...desired.keys()] as Permission[],
    },
  });
  refreshUsers();
  redirect(usersUrl("msg", "Permission overrides updated.", id));
}
