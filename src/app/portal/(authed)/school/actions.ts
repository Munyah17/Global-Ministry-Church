"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mustChangePassword } from "@/lib/password-change";
import { createServerSupabase } from "@/lib/supabase";

/**
 * Student submits (or re-submits) work for an assignment.
 * Re-submitting updates the previous ungraded submission in place. RLS and a
 * database trigger prevent students from altering grading columns.
 */
export async function submitAssignmentWork(formData: FormData) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");
  if (mustChangePassword(user)) redirect("/portal/change-password");

  const assignmentId = Number(formData.get("assignment_id")) || null;
  const body = String(formData.get("body") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  if (!assignmentId || (!body && !url)) return;

  const { data: student } = await supabase
    .from("school_students")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!student) return;

  const { data: existing } = await supabase
    .from("school_submissions")
    .select("id, score")
    .eq("assignment_id", assignmentId)
    .eq("student_id", student.id)
    .maybeSingle();

  // Graded submissions are locked. Ungraded work is updated in place so a
  // failed re-submit can never destroy the student's previous answer.
  if (existing && existing.score !== null) return;
  if (existing) {
    const { data: updated, error } = await supabase
      .from("school_submissions")
      .update({ body, url, submitted_at: new Date().toISOString() })
      .eq("id", existing.id)
      .is("score", null)
      .select("id")
      .maybeSingle();
    if (error) throw new Error("Could not update your submission.");
    if (!updated) throw new Error("This submission is already being graded and can no longer be changed.");
  } else {
    const { error } = await supabase.from("school_submissions").insert({
      assignment_id: assignmentId,
      student_id: student.id,
      body,
      url,
    });
    if (error) throw new Error("Could not submit your work. Check that the assignment is open to your programme.");
  }
  revalidatePath("/portal/school");
}

/** Student withdraws their own ungraded submission. */
export async function withdrawSubmission(formData: FormData) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");
  if (mustChangePassword(user)) redirect("/portal/change-password");

  const id = Number(formData.get("id")) || null;
  if (!id) return;

  const { data: student } = await supabase
    .from("school_students")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!student) return;

  // RLS only allows deleting own ungraded rows.
  const { error } = await supabase
    .from("school_submissions")
    .delete()
    .eq("id", id)
    .eq("student_id", student.id)
    .is("score", null);
  if (error) throw new Error("Could not withdraw the submission.");
  revalidatePath("/portal/school");
}

/** Student cancels a pending online checkout row they no longer intend to pay. */
export async function cancelPendingTuitionPayment(formData: FormData) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");
  if (mustChangePassword(user)) redirect("/portal/change-password");

  const id = Number(formData.get("id")) || null;
  if (!id) return;

  const { data: student } = await supabase
    .from("school_students")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!student) return;

  const { error } = await supabase
    .from("school_fees")
    .delete()
    .eq("id", id)
    .eq("student_id", student.id)
    .eq("status", "pending");
  if (error) throw new Error("Could not cancel the pending payment.");
  revalidatePath("/portal/school");
}
