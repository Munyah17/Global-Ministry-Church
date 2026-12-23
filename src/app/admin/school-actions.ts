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

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const num = (fd: FormData, k: string) => Number(fd.get(k)) || null;
const idOf = (fd: FormData) => Number(fd.get("id")) || null;
/** datetime-local input → ISO timestamptz (server-local interpretation). */
const dtOf = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

type Sb = ReturnType<typeof createServiceSupabase>;

/**
 * Writes a row; if the database hasn't had schema v5 applied yet the write
 * fails on unknown columns — retry once without the v5-only keys so the
 * pre-v5 behaviour keeps working.
 */
async function upsertRow(
  sb: Sb,
  table: string,
  row: Record<string, unknown>,
  id: number | null,
  v5Keys: string[] = []
) {
  const write = (r: Record<string, unknown>) =>
    id ? sb.from(table).update(r).eq("id", id) : sb.from(table).insert(r);
  const { error } = await write(row);
  if (error && v5Keys.length > 0) {
    const legacy = Object.fromEntries(
      Object.entries(row).filter(([k]) => !v5Keys.includes(k))
    );
    await write(legacy);
  }
}

const SCHOOL_PATHS = ["/admin/school", "/school", "/portal/school"];
function revalidate(...extra: string[]) {
  for (const p of [...SCHOOL_PATHS, ...extra]) revalidatePath(p);
}

// ---------- programmes (editor) ----------
export async function upsertSchoolProgramme(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  if (!title) return;
  const row = {
    title,
    year_label: str(formData, "year_label"),
    duration_label: str(formData, "duration_label"),
    description: str(formData, "description"),
    tuition_note: str(formData, "tuition_note"),
    sort_order: Number(formData.get("sort_order")) || 0,
    published: formData.get("published") === "on",
    requires_programme_id: num(formData, "requires_programme_id"),
    fee_amount: num(formData, "fee_amount"),
  };
  const id = idOf(formData);
  await upsertRow(sb, "school_programmes", row, id, ["requires_programme_id", "fee_amount"]);
  revalidate("/admin/school/programmes");
}

export async function deleteSchoolProgramme(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("school_programmes").delete().eq("id", id);
  revalidate("/admin/school/programmes");
}

// ---------- modules (editor) ----------
export async function upsertSchoolModule(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  const programme_id = num(formData, "programme_id");
  if (!title || !programme_id) return;
  const row = {
    title,
    programme_id,
    summary: str(formData, "summary"),
    sort_order: Number(formData.get("sort_order")) || 0,
  };
  const id = idOf(formData);
  if (id) await sb.from("school_modules").update(row).eq("id", id);
  else await sb.from("school_modules").insert(row);
  revalidate("/admin/school/programmes");
}

export async function deleteSchoolModule(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("school_modules").delete().eq("id", id);
  revalidate("/admin/school/programmes");
}

// ---------- intakes (editor) ----------
export async function upsertSchoolIntake(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const label = str(formData, "label");
  if (!label) return;
  const status = str(formData, "status");
  const row = {
    label,
    opens_on: str(formData, "opens_on") || null,
    closes_on: str(formData, "closes_on") || null,
    venue: str(formData, "venue"),
    status: ["upcoming", "open", "closed"].includes(status) ? status : "upcoming",
    notes: str(formData, "notes"),
    programme_id: num(formData, "programme_id"),
    capacity: num(formData, "capacity"),
  };
  const id = idOf(formData);
  await upsertRow(sb, "school_intakes", row, id, ["programme_id", "capacity"]);
  revalidate("/admin/school/intakes", "/school/apply");
}

export async function deleteSchoolIntake(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("school_intakes").delete().eq("id", id);
  revalidate("/admin/school/intakes", "/school/apply");
}

// ---------- updates: graduations / announcements / venue (editor) ----------
export async function upsertSchoolUpdate(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  if (!title) return;
  const kind = str(formData, "kind");
  const row = {
    title,
    kind: ["announcement", "graduation", "intake", "venue"].includes(kind)
      ? kind
      : "announcement",
    body: str(formData, "body"),
    event_date: str(formData, "event_date") || null,
    published: formData.get("published") === "on",
  };
  const id = idOf(formData);
  if (id) await sb.from("school_updates").update(row).eq("id", id);
  else await sb.from("school_updates").insert(row);
  revalidate("/admin/school/intakes");
}

export async function deleteSchoolUpdate(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("school_updates").delete().eq("id", id);
  revalidate("/admin/school/intakes");
}

// ---------- applications (admin) ----------
export async function decideApplication(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (!id) return;
  const status = str(formData, "status");
  if (!["submitted", "reviewing", "accepted", "waitlisted", "rejected"].includes(status)) return;
  await sb
    .from("school_applications")
    .update({
      status,
      decision_note: str(formData, "decision_note"),
      decided_at: new Date().toISOString(),
      applicant_id: str(formData, "applicant_id") || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  revalidate("/admin/school/applications");
}

export async function deleteApplication(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("school_applications").delete().eq("id", id);
  revalidate("/admin/school/applications");
}

// ---------- students (admin) ----------
export async function upsertStudent(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const user_id = str(formData, "user_id");
  if (!user_id) return;
  const status = str(formData, "status");
  const row = {
    user_id,
    application_id: num(formData, "application_id"),
    programme_id: num(formData, "programme_id"),
    intake_id: num(formData, "intake_id"),
    student_number: str(formData, "student_number"),
    status: ["active", "deferred", "graduated", "withdrawn"].includes(status)
      ? status
      : "active",
    enrolled_on: str(formData, "enrolled_on") || new Date().toISOString().slice(0, 10),
  };
  const id = idOf(formData);
  if (id) await sb.from("school_students").update(row).eq("id", id);
  else await sb.from("school_students").insert(row);
  revalidate("/admin/school/students");
}

export async function deleteStudent(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("school_students").delete().eq("id", id);
  revalidate("/admin/school/students");
}

// ---------- materials (editor) ----------
export async function upsertSchoolMaterial(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  if (!title) return;
  const kind = str(formData, "kind");
  const row = {
    title,
    kind: ["note", "link", "document", "book"].includes(kind) ? kind : "note",
    programme_id: num(formData, "programme_id"),
    module_id: num(formData, "module_id"),
    body: str(formData, "body"),
    url: str(formData, "url"),
    published: formData.get("published") === "on",
    required: formData.get("required") === "on",
  };
  const id = idOf(formData);
  await upsertRow(sb, "school_materials", row, id, ["required"]);
  revalidate("/admin/school/materials");
}

export async function deleteSchoolMaterial(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("school_materials").delete().eq("id", id);
  revalidate("/admin/school/materials");
}

// ---------- results (admin) ----------
export async function upsertSchoolResult(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const student_id = num(formData, "student_id");
  const label = str(formData, "label");
  if (!student_id || !label) return;
  const kind = str(formData, "kind");
  const row = {
    student_id,
    module_id: num(formData, "module_id"),
    label,
    grade: str(formData, "grade"),
    note: str(formData, "note"),
    released: formData.get("released") === "on",
    awarded_on: str(formData, "awarded_on") || new Date().toISOString().slice(0, 10),
    kind: ["assignment", "exam", "test", "project", "module", "assessment", "overall", "other"].includes(kind)
      ? kind
      : "assessment",
    score: num(formData, "score"),
    max_score: num(formData, "max_score"),
  };
  const id = idOf(formData);
  await upsertRow(sb, "school_results", row, id, ["kind", "score", "max_score"]);
  revalidate("/admin/school/students");
}

export async function deleteSchoolResult(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("school_results").delete().eq("id", id);
  revalidate("/admin/school/students");
}

// ---------- awards (admin) ----------
export async function addSchoolAward(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const student_id = num(formData, "student_id");
  const title = str(formData, "title");
  if (!student_id || !title) return;
  const row = {
    student_id,
    title,
    note: str(formData, "note"),
    awarded_on: str(formData, "awarded_on") || new Date().toISOString().slice(0, 10),
    certificate_no: str(formData, "certificate_no"),
    verify_code: str(formData, "verify_code"),
    file_url: str(formData, "file_url"),
  };
  await upsertRow(sb, "school_awards", row, idOf(formData), [
    "certificate_no",
    "verify_code",
    "file_url",
  ]);
  revalidate("/admin/school/students");
}

export async function deleteSchoolAward(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("school_awards").delete().eq("id", id);
  revalidate("/admin/school/students");
}

// ---------- fees (admin) ----------
export async function upsertSchoolFee(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const student_id = num(formData, "student_id");
  const amount = Number(formData.get("amount"));
  if (!student_id || !Number.isFinite(amount) || amount <= 0) return;
  const status = str(formData, "status");
  const row = {
    student_id,
    amount,
    currency: str(formData, "currency") || "USD",
    method: str(formData, "method") || "other",
    reference: str(formData, "reference"),
    status: ["pending", "received", "waived"].includes(status) ? status : "received",
    note: str(formData, "note"),
    paid_on: str(formData, "paid_on") || new Date().toISOString().slice(0, 10),
  };
  const id = idOf(formData);
  if (id) await sb.from("school_fees").update(row).eq("id", id);
  else await sb.from("school_fees").insert(row);
  revalidate("/admin/school/students");
}

export async function deleteSchoolFee(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("school_fees").delete().eq("id", id);
  revalidate("/admin/school/students");
}

// ---------- sessions / class schedule (editor) ----------
export async function upsertSchoolSession(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  const starts_at = dtOf(formData, "starts_at");
  if (!title || !starts_at) return;
  const row = {
    title,
    programme_id: num(formData, "programme_id"),
    module_id: num(formData, "module_id"),
    starts_at,
    ends_at: dtOf(formData, "ends_at"),
    venue: str(formData, "venue"),
    meeting_url: str(formData, "meeting_url"),
    description: str(formData, "description"),
    published: formData.get("published") === "on",
  };
  await upsertRow(sb, "school_sessions", row, idOf(formData));
  revalidate("/admin/school/schedule");
}

export async function deleteSchoolSession(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("school_sessions").delete().eq("id", id);
  revalidate("/admin/school/schedule");
}

// ---------- assignments & exams (editor) ----------
export async function upsertSchoolAssignment(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const title = str(formData, "title");
  if (!title) return;
  const kind = str(formData, "kind");
  const row = {
    title,
    kind: ["assignment", "exam", "test", "project"].includes(kind) ? kind : "assignment",
    programme_id: num(formData, "programme_id"),
    module_id: num(formData, "module_id"),
    brief: str(formData, "brief"),
    due_at: dtOf(formData, "due_at"),
    max_score: num(formData, "max_score"),
    published: formData.get("published") === "on",
  };
  await upsertRow(sb, "school_assignments", row, idOf(formData));
  revalidate("/admin/school/assignments");
}

export async function deleteSchoolAssignment(formData: FormData) {
  const sb = await serviceOrFail("editor");
  const id = idOf(formData);
  if (id) await sb.from("school_assignments").delete().eq("id", id);
  revalidate("/admin/school/assignments");
}

// ---------- submission grading (admin) ----------
export async function gradeSchoolSubmission(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (!id) return;
  const score = num(formData, "score");
  await sb
    .from("school_submissions")
    .update({
      score,
      feedback: str(formData, "feedback"),
      graded_at: score === null ? null : new Date().toISOString(),
    })
    .eq("id", id);
  revalidate("/admin/school/assignments");
}

export async function deleteSchoolSubmission(formData: FormData) {
  const sb = await serviceOrFail("admin");
  const id = idOf(formData);
  if (id) await sb.from("school_submissions").delete().eq("id", id);
  revalidate("/admin/school/assignments");
}
