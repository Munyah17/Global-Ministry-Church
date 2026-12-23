"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase";

/**
 * Student submits (or re-submits) work for an assignment.
 * Re-submitting replaces the previous ungraded submission — students have no
 * update policy under RLS, so grading columns can never be altered by them.
 */
export async function submitAssignmentWork(formData: FormData) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");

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

  // Graded submissions are locked.
  if (existing && existing.score !== null) return;
  if (existing) {
    await supabase.from("school_submissions").delete().eq("id", existing.id);
  }

  await supabase.from("school_submissions").insert({
    assignment_id: assignmentId,
    student_id: student.id,
    body,
    url,
  });
  revalidatePath("/portal/school");
}

/** Student withdraws their own ungraded submission. */
export async function withdrawSubmission(formData: FormData) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");

  const id = Number(formData.get("id")) || null;
  if (!id) return;

  const { data: student } = await supabase
    .from("school_students")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!student) return;

  // RLS only allows deleting own ungraded rows.
  await supabase
    .from("school_submissions")
    .delete()
    .eq("id", id)
    .eq("student_id", student.id)
    .is("score", null);
  revalidatePath("/portal/school");
}
