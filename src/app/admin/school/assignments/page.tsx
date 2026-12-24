import Link from "next/link";
import {
  deleteSchoolAssignment,
  deleteSchoolSubmission,
  gradeSchoolSubmission,
  upsertSchoolAssignment,
} from "@/app/admin/school-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole, adminSession } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

function toLocalInput(iso: unknown) {
  if (!iso || typeof iso !== "string") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtWhen(iso: string | null) {
  if (!iso) return "No due date";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "No due date";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isPast(iso: string | null) {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return !Number.isNaN(t) && t < Date.now();
}

const KIND_STYLE: Record<string, string> = {
  assignment: "bg-navy-100 text-navy-700",
  exam: "bg-red-50 text-red-700",
  test: "bg-gold-100 text-gold-700",
  project: "bg-green-100 text-green-700",
};

export default async function AdminSchoolAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; assignment?: string }>;
}) {
  const { edit, assignment } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  const session = await adminSession();
  return (
    <AdminGuard permission="school.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <p className="text-sm"><Link href="/admin/school" className="font-semibold text-gold-700">← School of Ministry</Link></p>
        <h1 className="font-display mt-2 text-3xl font-bold text-navy-950">Assignments &amp; exams</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Set briefs with due dates, then review and grade student submissions.
        </p>
        {serviceConfigured() ? (
          <Manager
            edit={Number(edit) || null}
            assignmentId={Number(assignment) || null}
            canGrade={hasPermission(session, "school.grading.manage")}
          />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function Manager({
  edit,
  assignmentId,
  canGrade,
}: {
  edit: number | null;
  assignmentId: number | null;
  canGrade: boolean;
}) {
  const sb = createServiceSupabase();
  const [{ data: rows, error }, { data: programmes }, { data: modules }, { data: editing }] =
    await Promise.all([
      sb.from("school_assignments").select("*").order("due_at", { ascending: true, nullsFirst: false }),
      sb.from("school_programmes").select("id, title"),
      sb.from("school_modules").select("id, programme_id, title"),
      edit
        ? sb.from("school_assignments").select("*").eq("id", edit).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  if (error) {
    return (
      <div className="card mt-8 p-8 text-sm text-navy-700/85">
        The <code className="font-mono text-xs">school_assignments</code> table isn&apos;t available yet —
        apply schema v5 (see <code className="font-mono text-xs">supabase/schema.sql</code>) to enable assignments.
      </div>
    );
  }

  const progName = (id: number | null) => programmes?.find((p) => p.id === id)?.title ?? "";
  const modName = (id: number | null) => modules?.find((m) => m.id === id)?.title ?? "";

  // ---- submissions detail view ----
  if (assignmentId) {
    const a = (rows ?? []).find((r) => r.id === assignmentId);
    if (!a) return <p className="card mt-8 p-8 text-sm">Assignment not found.</p>;
    if (!canGrade) {
      return (
        <div className="card mt-8 p-8 text-sm text-navy-700/85">
          Only administrators can review student submissions because they contain personal student information.
        </div>
      );
    }
    const [{ data: subs }, { data: students }, { data: profiles }] = await Promise.all([
      sb.from("school_submissions").select("*").eq("assignment_id", a.id).order("submitted_at", { ascending: false }),
      sb.from("school_students").select("id, user_id, student_number"),
      sb.from("profiles").select("id, full_name, email"),
    ]);
    const person = (studentId: number) => {
      const st = (students ?? []).find((s) => s.id === studentId);
      const p = st ? (profiles ?? []).find((x) => x.id === st.user_id) : null;
      return { name: p?.full_name || p?.email || "Student", number: st?.student_number ?? "" };
    };
    const overdue = isPast(a.due_at);

    return (
      <div className="mt-8">
        <Link href="/admin/school/assignments" className="text-sm font-semibold text-gold-700">← All assignments</Link>
        <div className="card mt-4 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${KIND_STYLE[a.kind] ?? KIND_STYLE.assignment}`}>{a.kind}</span>
            <h2 className="font-display text-2xl font-bold text-navy-950">{a.title}</h2>
          </div>
          <p className="mt-1 text-sm text-navy-700/80">
            Due {fmtWhen(a.due_at)}{overdue && " (passed)"} · {a.max_score ? `out of ${a.max_score} marks` : "no max score"} · {(subs ?? []).length} submission{(subs ?? []).length === 1 ? "" : "s"}
          </p>
          {a.brief && <p className="mt-2 whitespace-pre-wrap text-sm text-navy-800">{a.brief}</p>}
        </div>

        <ul className="mt-6 space-y-4">
          {(subs ?? []).length === 0 && (
            <li className="card p-8 text-center text-sm text-navy-700/80">No submissions yet.</li>
          )}
          {(subs ?? []).map((sub) => {
            const who = person(sub.student_id);
            return (
              <li key={sub.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-navy-950">{who.name}</p>
                    <p className="text-xs text-navy-700/60">
                      {who.number && `${who.number} · `}submitted {fmtWhen(sub.submitted_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {sub.score !== null && (
                      <span className="font-display text-lg font-bold text-gold-700">
                        {sub.score}{a.max_score ? `/${a.max_score}` : ""}
                      </span>
                    )}
                    {canGrade && (
                      <form action={deleteSchoolSubmission}>
                        <input type="hidden" name="id" value={sub.id} />
                        <ConfirmActionButton
                      title="Delete record?"
                      message="Delete this record? This cannot be undone."
                      confirmLabel="Delete"
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </ConfirmActionButton>
                      </form>
                    )}
                  </div>
                </div>
                {sub.body && (
                  <p className="mt-3 whitespace-pre-wrap rounded-xl bg-navy-50 p-4 text-sm leading-relaxed text-navy-800">{sub.body}</p>
                )}
                {sub.url && (
                  <a href={sub.url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-sm font-semibold text-gold-700 underline underline-offset-4">
                    Open attached link
                  </a>
                )}
                {sub.feedback && (
                  <p className="mt-2 rounded-xl bg-gold-100/50 p-3 text-sm text-navy-800">
                    <span className="text-xs font-bold uppercase tracking-widest text-gold-600">Feedback — </span>
                    {sub.feedback}
                  </p>
                )}
                {canGrade && (
                  <form action={gradeSchoolSubmission} className="mt-4 grid gap-2 sm:grid-cols-[120px_1fr_auto]">
                    <input type="hidden" name="id" value={sub.id} />
                    <input name="score" type="number" step="0.5" min="0" max={a.max_score ?? undefined} placeholder="Score" defaultValue={sub.score ?? ""} className={inputCls} />
                    <input name="feedback" placeholder="Feedback for the student" defaultValue={sub.feedback ?? ""} className={inputCls} />
                    <button type="submit" className="btn-primary !py-2 text-xs">Save grade</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // ---- list + editor ----
  const e = editing as Record<string, string | number | boolean | null> | null;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertSchoolAssignment} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit assignment" : "New assignment / exam"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="title" required placeholder="Title (e.g. Module 3 essay)" defaultValue={String(e?.title ?? "")} className={inputCls} />
        <select name="kind" defaultValue={String(e?.kind ?? "assignment")} className={inputCls}>
          <option value="assignment">Assignment</option>
          <option value="exam">Exam</option>
          <option value="test">Test / quiz</option>
          <option value="project">Project</option>
        </select>
        <select name="programme_id" defaultValue={String(e?.programme_id ?? "")} className={inputCls}>
          <option value="">— All programmes —</option>
          {(programmes ?? []).map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
        <select name="module_id" defaultValue={String(e?.module_id ?? "")} className={inputCls}>
          <option value="">— Module (optional) —</option>
          {(modules ?? []).map((m) => (
            <option key={m.id} value={m.id}>
              {progName(m.programme_id)} → {m.title}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-navy-700">
            Due
            <input name="due_at" type="datetime-local" defaultValue={toLocalInput(e?.due_at)} className={`${inputCls} mt-1`} />
          </label>
          <label className="block text-xs font-semibold text-navy-700">
            Max score
            <input name="max_score" type="number" step="1" min="1" placeholder="e.g. 100" defaultValue={String(e?.max_score ?? "")} className={`${inputCls} mt-1`} />
          </label>
        </div>
        <textarea name="brief" rows={5} placeholder="Brief / instructions for students" defaultValue={String(e?.brief ?? "")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
          Published
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Save assignment"}</button>
          {e && <Link href="/admin/school/assignments" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        {(rows ?? []).length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No assignments yet.</div>
        )}
        {(rows ?? []).map((a) => (
          <div key={a.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${KIND_STYLE[a.kind] ?? KIND_STYLE.assignment}`}>{a.kind}</span>
                <p className="font-semibold text-navy-950">{a.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${a.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {a.published ? "Published" : "Draft"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {[progName(a.programme_id) || "All programmes", modName(a.module_id)].filter(Boolean).join(" → ")}
                {" · "}due {fmtWhen(a.due_at)}{a.max_score ? ` · ${a.max_score} marks` : ""}
              </p>
              {a.brief && <p className="mt-1 line-clamp-2 text-sm text-navy-700/85">{a.brief}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {canGrade && (
                <Link href={`/admin/school/assignments?assignment=${a.id}`} className="text-xs font-semibold text-gold-700 hover:underline">
                  Submissions
                </Link>
              )}
              <Link href={`/admin/school/assignments?edit=${a.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteSchoolAssignment}>
                <input type="hidden" name="id" value={a.id} />
                <ConfirmActionButton
                      title="Delete record?"
                      message="Delete this record? This cannot be undone."
                      confirmLabel="Delete"
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </ConfirmActionButton>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
