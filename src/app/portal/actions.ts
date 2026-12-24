"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mustChangePassword } from "@/lib/password-change";
import { createServerSupabase, createServiceSupabase, serviceConfigured } from "@/lib/supabase";

async function requireUser() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");
  if (mustChangePassword(user)) redirect("/portal/change-password");
  return { supabase, user };
}

/** Complete the one-time forced password change and clear the server-controlled flag. */
export async function completePasswordChange(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (password !== confirm) return { ok: false, error: "Passwords do not match." };

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!mustChangePassword(user)) {
    return { ok: false, error: "This account does not need a first-login password change." };
  }
  if (!serviceConfigured()) {
    return { ok: false, error: "Password changes are not configured on this site." };
  }

  const service = createServiceSupabase();
  const { data: existing, error: lookupError } = await service.auth.admin.getUserById(user.id);
  if (lookupError || !existing.user) {
    return { ok: false, error: lookupError?.message ?? "Account not found." };
  }

  const userMetadata = { ...(existing.user.user_metadata ?? {}) };
  delete userMetadata.must_change_password;
  const appMetadata = { ...(existing.user.app_metadata ?? {}) };
  delete appMetadata.must_change_password;

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) return { ok: false, error: passwordError.message };

  const { error } = await service.auth.admin.updateUserById(user.id, {
    user_metadata: userMetadata,
    app_metadata: appMetadata,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateProfile(formData: FormData) {
  const { supabase, user } = await requireUser();
  await supabase
    .from("profiles")
    .update({
      full_name: String(formData.get("full_name") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  revalidatePath("/portal/profile");
}

export async function joinMinistry(formData: FormData) {
  const { supabase, user } = await requireUser();
  const ministry = String(formData.get("ministry") ?? "");
  if (!ministry) return;
  await supabase
    .from("ministry_signups")
    .upsert({ member_id: user.id, ministry }, { onConflict: "member_id,ministry" });
  revalidatePath("/portal/profile");
}

export async function leaveMinistry(formData: FormData) {
  const { supabase, user } = await requireUser();
  await supabase
    .from("ministry_signups")
    .delete()
    .eq("member_id", user.id)
    .eq("ministry", String(formData.get("ministry") ?? ""));
  revalidatePath("/portal/profile");
}

export async function makePledge(formData: FormData) {
  const { supabase, user } = await requireUser();
  const amount = Number(formData.get("amount"));
  if (!Number.isFinite(amount) || amount <= 0) return;
  await supabase.from("pledges").insert({
    member_id: user.id,
    amount,
    note: String(formData.get("note") ?? "").trim(),
  });
  revalidatePath("/portal/giving");
}

export async function cancelPledge(formData: FormData) {
  const { supabase, user } = await requireUser();
  await supabase
    .from("pledges")
    .update({ status: "cancelled" })
    .eq("id", Number(formData.get("id")))
    .eq("member_id", user.id)
    .eq("status", "open");
  revalidatePath("/portal/giving");
}

/** Student logs a tuition payment they're about to make online (pending until the office confirms). */
export async function logTuitionPayment(
  studentId: number,
  amount: number,
  method: string,
  reference: string
) {
  const { supabase } = await requireUser();
  if (!Number.isFinite(amount) || amount <= 0) return;
  // RLS restricts this to the student's own pending records.
  const { error } = await supabase.from("school_fees").insert({
    student_id: studentId,
    amount,
    method,
    reference,
    status: "pending",
    note: "Online checkout",
  });
  if (error) throw new Error("Could not record the pending tuition payment.");
  revalidatePath("/portal/school");
}

/** Remove a pending checkout row when checkout could not even be started. */
export async function discardPendingTuitionPayment(studentId: number, reference: string) {
  const { supabase, user } = await requireUser();
  const safeReference = reference.trim().slice(0, 120);
  if (!safeReference || !serviceConfigured()) return;

  const { data: student } = await supabase
    .from("school_students")
    .select("id")
    .eq("id", studentId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!student) return;

  const { error } = await createServiceSupabase()
    .from("school_fees")
    .delete()
    .eq("student_id", studentId)
    .eq("reference", safeReference)
    .eq("status", "pending");
  if (error) throw new Error("Could not discard the pending tuition payment.");
  revalidatePath("/portal/school");
}
