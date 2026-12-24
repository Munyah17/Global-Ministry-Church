"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { mustChangePassword } from "@/lib/password-change";
import { requirePortalUser } from "@/lib/portal-user";
import { clearRateLimit, consumeRateLimit, rateLimitKey, requestIp } from "@/lib/rate-limit";
import { createServerSupabase, createServiceSupabase, serviceConfigured } from "@/lib/supabase";

type WriteResult = { error: { message: string } | null };

async function must(query: unknown, label: string) {
  const { error } = await (query as Promise<WriteResult>);
  if (error) throw new Error(`${label}: ${error.message}`);
}

async function savePasswordAndClearForcedFlag(
  supabase: Awaited<ReturnType<typeof createServerSupabase>>,
  userId: string,
  password: string
) {
  if (!serviceConfigured()) return "Password changes are not configured on this site.";

  const service = createServiceSupabase();
  const { data: existing, error: lookupError } = await service.auth.admin.getUserById(userId);
  if (lookupError || !existing.user) return lookupError?.message ?? "Account not found.";

  const userMetadata = { ...(existing.user.user_metadata ?? {}) };
  userMetadata.must_change_password = null;
  const appMetadata = { ...(existing.user.app_metadata ?? {}) };
  appMetadata.must_change_password = null;

  const { error: passwordError } = await supabase.auth.updateUser({ password });
  if (passwordError) return passwordError.message;

  const { error } = await service.auth.admin.updateUserById(userId, {
    user_metadata: userMetadata,
    app_metadata: appMetadata,
  });
  return error?.message ?? null;
}

function validPasswordPair(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };
  return { password };
}

export async function completePasswordChange(formData: FormData) {
  const input = validPasswordPair(formData);
  if (!input.password) return { ok: false, error: input.error };

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (!mustChangePassword(user)) {
    return { ok: false, error: "This account does not need a first-login password change." };
  }

  const error = await savePasswordAndClearForcedFlag(supabase, user.id, input.password);
  if (error) return { ok: false, error };
  return { ok: true };
}

export async function completePasswordReset(formData: FormData) {
  const input = validPasswordPair(formData);
  if (!input.password) return { ok: false, error: input.error };

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "This reset link is invalid or has expired." };

  if (mustChangePassword(user)) {
    const error = await savePasswordAndClearForcedFlag(supabase, user.id, input.password);
    if (error) return { ok: false, error };
    return { ok: true };
  }

  const { error } = await supabase.auth.updateUser({ password: input.password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

type PortalAuthResult =
  | { ok: true; confirmationRequired?: boolean }
  | { ok: false; error: string };

function rateError(retryAfter: number) {
  const minutes = Math.max(1, Math.ceil(retryAfter / 60));
  return `Too many attempts. Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

export async function signInPortal(formData: FormData): Promise<PortalAuthResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { ok: false, error: "Email and password are required." };
  const key = rateLimitKey("portal-signin", await requestIp(), email);
  const retryAfter = await consumeRateLimit(key, 8, 10 * 60 * 1000);
  if (retryAfter) return { ok: false, error: rateError(retryAfter) };

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  await clearRateLimit(key);
  return { ok: true };
}

export async function requestPortalPasswordReset(formData: FormData): Promise<PortalAuthResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { ok: false, error: "Email is required." };
  const retryAfter = await consumeRateLimit(
    rateLimitKey("portal-password-reset", await requestIp(), email),
    5,
    15 * 60 * 1000
  );
  if (retryAfter) return { ok: false, error: rateError(retryAfter) };

  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  let redirectBase = configuredUrl;
  if (!redirectBase) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
    const proto = h.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
    redirectBase = `${proto}://${host}`;
  }
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${redirectBase}/portal/reset-password`,
  });
  if (error) console.error("Password reset request failed:", error.message);
  return { ok: true };
}

export async function signUpPortal(formData: FormData): Promise<PortalAuthResult> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName || !email || !password) return { ok: false, error: "Name, email and password are required." };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  const retryAfter = await consumeRateLimit(
    rateLimitKey("portal-signup", await requestIp(), email),
    5,
    60 * 60 * 1000
  );
  if (retryAfter) return { ok: false, error: rateError(retryAfter) };

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, confirmationRequired: !data.session };
}

export async function changeOwnPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
  if (password !== confirm) return { ok: false, error: "Passwords do not match." };

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Your session has expired. Sign in again." };
  if (mustChangePassword(user)) {
    return { ok: false, error: "Use the first-login password change flow for this account." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateProfile(formData: FormData) {
  const { supabase, user } = await requirePortalUser();
  await must(
    supabase
      .from("profiles")
      .update({
        full_name: String(formData.get("full_name") ?? "").trim(),
        phone: String(formData.get("phone") ?? "").trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id),
    "update profile"
  );
  revalidatePath("/portal/profile");
}

export async function joinMinistry(formData: FormData) {
  const { supabase, user } = await requirePortalUser();
  const ministry = String(formData.get("ministry") ?? "");
  if (!ministry) return;
  await must(
    supabase
      .from("ministry_signups")
      .upsert({ member_id: user.id, ministry }, { onConflict: "member_id,ministry" }),
    "join ministry"
  );
  revalidatePath("/portal/profile");
}

export async function leaveMinistry(formData: FormData) {
  const { supabase, user } = await requirePortalUser();
  await must(
    supabase
      .from("ministry_signups")
      .delete()
      .eq("member_id", user.id)
      .eq("ministry", String(formData.get("ministry") ?? "")),
    "leave ministry"
  );
  revalidatePath("/portal/profile");
}

export async function makePledge(formData: FormData) {
  const { supabase, user } = await requirePortalUser();
  const amount = Number(formData.get("amount"));
  if (!Number.isFinite(amount) || amount <= 0) return;
  await must(
    supabase.from("pledges").insert({
      member_id: user.id,
      amount,
      note: String(formData.get("note") ?? "").trim(),
    }),
    "create pledge"
  );
  revalidatePath("/portal/giving");
}

export async function cancelPledge(formData: FormData) {
  const { supabase, user } = await requirePortalUser();
  await must(
    supabase
      .from("pledges")
      .update({ status: "cancelled" })
      .eq("id", Number(formData.get("id")))
      .eq("member_id", user.id)
      .eq("status", "open"),
    "cancel pledge"
  );
  revalidatePath("/portal/giving");
}

/** Student logs a tuition payment they're about to make online (pending until the office confirms). */
export async function logTuitionPayment(
  studentId: number,
  amount: number,
  method: string,
  reference: string
) {
  const { supabase } = await requirePortalUser();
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
  const { supabase, user } = await requirePortalUser();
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
