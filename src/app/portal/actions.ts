"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase";

async function requireUser() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");
  return { supabase, user };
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
  await supabase.from("school_fees").insert({
    student_id: studentId,
    amount,
    method,
    reference,
    status: "pending",
    note: "Online checkout",
  });
  revalidatePath("/portal/school");
}
