import Link from "next/link";
import {
  addSchoolAward,
  deleteSchoolAward,
  deleteSchoolFee,
  deleteSchoolResult,
  deleteStudent,
  upsertSchoolFee,
  upsertSchoolResult,
  upsertStudent,
} from "@/app/admin/school-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

const STATUS_STYLE: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  deferred: "bg-gold-100 text-gold-700",
  graduated: "bg-navy-950 text-gold-400",
  withdrawn: "bg-red-50 text-red-700",
};

export default async function AdminSchoolStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; edit?: string; enrol?: string }>;
}) {
  const { student, edit, enrol } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="school.students.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <p className="text-sm"><Link href="/admin/school" className="font-semibold text-gold-700">← School of Ministry</Link></p>
        <h1 className="font-display mt-2 text-3xl font-bold text-navy-950">Students</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Enrol accepted applicants, then manage their fees, results and awards.
        </p>
        {serviceConfigured() ? (
          <Manager
            studentId={Number(student) || null}
            edit={Number(edit) || null}
            enrol={Number(enrol) || null}
          />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function Manager({
  studentId,
  edit,
  enrol,
}: {
  studentId: number | null;
  edit: number | null;
  enrol: number | null;
}) {
  const sb = createServiceSupabase();
  const [
    { data: students },
    { data: profiles },
    { data: programmes },
    { data: intakes },
    { data: modules },
  ] = await Promise.all([
    sb.from("school_students").select("*").order("created_at", { ascending: false }),
    sb.from("profiles").select("id, full_name, email").order("full_name"),
    sb.from("school_programmes").select("id, title"),
    sb.from("school_intakes").select("id, label"),
    sb.from("school_modules").select("id, programme_id, title"),
  ]);

  const person = (uid: string) => profiles?.find((p) => p.id === uid);
  const progName = (id: number | null) => programmes?.find((p) => p.id === id)?.title ?? "—";
  const intakeName = (id: number | null) => intakes?.find((i) => i.id === id)?.label ?? "—";

  // ---- detail view ----
  if (studentId) {
    const st = (students ?? []).find((s) => s.id === studentId);
    if (!st) return <p className="card mt-8 p-8 text-sm">Student not found.</p>;
    const p = person(st.user_id);
    const [{ data: fees }, { data: results }, { data: awards }] = await Promise.all([
      sb.from("school_fees").select("*").eq("student_id", st.id).order("paid_on", { ascending: false }),
      sb.from("school_results").select("*").eq("student_id", st.id).order("awarded_on", { ascending: false }),
      sb.from("school_awards").select("*").eq("student_id", st.id).order("awarded_on", { ascending: false }),
    ]);
    const paid = (fees ?? []).filter((f) => f.status === "received").reduce((s, f) => s + Number(f.amount), 0);
    const progModules = (modules ?? []).filter((m) => m.programme_id === st.programme_id);

    return (
      <div className="mt-8">
        <Link href="/admin/school/students" className="text-sm font-semibold text-gold-700">← All students</Link>
        <div className="card mt-4 p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-bold text-navy-950">
              {p?.full_name || p?.email || "Student"}
            </h2>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[st.status]}`}>{st.status}</span>
            {st.student_number && <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs text-navy-600">{st.student_number}</span>}
          </div>
          <p className="mt-1 text-sm text-navy-700/80">
            {progName(st.programme_id)} · {intakeName(st.intake_id)} · enrolled {formatDate(st.enrolled_on)}
            {p?.email && ` · ${p.email}`}
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* fees */}
          <section>
            <h3 className="font-display text-xl font-bold text-navy-950">
              Fees &amp; tuition <span className="text-sm font-semibold text-gold-700">(${paid.toFixed(0)} received)</span>
            </h3>
            <form action={upsertSchoolFee} className="card mt-4 space-y-3 p-5">
              <input type="hidden" name="student_id" value={st.id} />
              <div className="grid grid-cols-2 gap-2">
                <input name="amount" type="number" step="0.01" min="1" required placeholder="Amount" className={inputCls} />
                <select name="method" className={inputCls}>
                  <option value="ecocash">EcoCash</option>
                  <option value="innbucks">InnBucks</option>
                  <option value="paynow">Paynow</option>
                  <option value="stripe">Stripe</option>
                  <option value="bank">Bank transfer</option>
                  <option value="cash">Cash</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <input name="reference" placeholder="Reference / receipt no." className={inputCls} />
              <div className="grid grid-cols-2 gap-2">
                <select name="status" className={inputCls}>
                  <option value="received">Received</option>
                  <option value="pending">Pending</option>
                  <option value="waived">Waived</option>
                </select>
                <input name="paid_on" type="date" className={inputCls} />
              </div>
              <input name="note" placeholder="Note (e.g. Term 1 tuition)" className={inputCls} />
              <button type="submit" className="btn-primary w-full !py-2 text-xs">Record payment</button>
            </form>
            <ul className="mt-4 space-y-2">
              {(fees ?? []).map((f) => (
                <li key={f.id} className="card flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm">
                    <span className="font-semibold text-navy-950">${Number(f.amount).toFixed(2)}</span>
                    <span className="ml-2 text-navy-700/80">{f.method}</span>
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${f.status === "received" ? "bg-green-100 text-green-700" : f.status === "pending" ? "bg-gold-100 text-gold-700" : "bg-navy-100 text-navy-600"}`}>{f.status}</span>
                    <span className="block text-xs text-navy-700/60">
                      {formatDate(f.paid_on)}{f.reference && ` · ${f.reference}`}{f.note && ` · ${f.note}`}
                    </span>
                  </span>
                  <form action={deleteSchoolFee}>
                    <input type="hidden" name="id" value={f.id} />
                    <ConfirmActionButton
                      title="Delete record?"
                      message="Delete this record? This cannot be undone."
                      confirmLabel="Delete"
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </ConfirmActionButton>
                  </form>
                </li>
              ))}
            </ul>
          </section>

          {/* results */}
          <section>
            <h3 className="font-display text-xl font-bold text-navy-950">Results &amp; assessments</h3>
            <form action={upsertSchoolResult} className="card mt-4 space-y-3 p-5">
              <input type="hidden" name="student_id" value={st.id} />
              <input name="label" required placeholder="Assessment (e.g. Module 3 exam)" className={inputCls} />
              <div className="grid grid-cols-2 gap-2">
                <select name="kind" className={inputCls}>
                  <option value="assessment">Assessment</option>
                  <option value="assignment">Assignment</option>
                  <option value="exam">Exam</option>
                  <option value="test">Test / quiz</option>
                  <option value="project">Project</option>
                  <option value="module">Module grade</option>
                  <option value="overall">Overall / final</option>
                  <option value="other">Other</option>
                </select>
                <select name="module_id" className={inputCls}>
                  <option value="">— Module (optional) —</option>
                  {progModules.map((m) => (
                    <option key={m.id} value={m.id}>{m.title}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="score" type="number" step="0.5" min="0" placeholder="Score (e.g. 78)" className={inputCls} />
                <input name="max_score" type="number" step="1" min="1" placeholder="Out of (e.g. 100)" className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input name="grade" placeholder="Grade text (e.g. Distinction)" className={inputCls} />
                <input name="awarded_on" type="date" className={inputCls} />
              </div>
              <input name="note" placeholder="Note (optional)" className={inputCls} />
              <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
                <input type="checkbox" name="released" className="h-4 w-4 accent-gold-600" />
                Released (visible to the student)
              </label>
              <button type="submit" className="btn-primary w-full !py-2 text-xs">Record result</button>
            </form>
            <ul className="mt-4 space-y-2">
              {(results ?? []).map((r) => (
                <li key={r.id} className="card flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm">
                    <span className="font-semibold text-navy-950">{r.label}</span>
                    {r.score !== null && r.score !== undefined && (
                      <span className="ml-2 font-bold text-gold-700">
                        {r.score}{r.max_score ? `/${r.max_score}` : ""}
                      </span>
                    )}
                    {r.grade && <span className="ml-2 font-bold text-gold-700">{r.grade}</span>}
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${r.released ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                      {r.released ? "released" : "held"}
                    </span>
                    <span className="block text-xs text-navy-700/60">
                      {r.kind && r.kind !== "assessment" ? `${r.kind} · ` : ""}
                      {modules?.find((m) => m.id === r.module_id)?.title ?? ""} {formatDate(r.awarded_on)}
                    </span>
                  </span>
                  <form action={deleteSchoolResult}>
                    <input type="hidden" name="id" value={r.id} />
                    <ConfirmActionButton
                      title="Delete record?"
                      message="Delete this record? This cannot be undone."
                      confirmLabel="Delete"
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </ConfirmActionButton>
                  </form>
                </li>
              ))}
            </ul>
          </section>

          {/* awards */}
          <section>
            <h3 className="font-display text-xl font-bold text-navy-950">Awards</h3>
            <form action={addSchoolAward} className="card mt-4 space-y-3 p-5">
              <input type="hidden" name="student_id" value={st.id} />
              <input name="title" required placeholder="Award (e.g. Certificate in Theology)" className={inputCls} />
              <input name="awarded_on" type="date" className={inputCls} />
              <input name="note" placeholder="Note (e.g. with distinction)" className={inputCls} />
              <input name="certificate_no" placeholder="Certificate no. (e.g. GSOM-CERT-2026-001)" className={inputCls} />
              <input name="verify_code" placeholder="Verify code (blank auto-generates)" className={inputCls} />
              <input name="file_url" type="url" placeholder="Certificate file URL (PDF/image)" className={inputCls} />
              <button type="submit" className="btn-primary w-full !py-2 text-xs">Add award</button>
            </form>
            <ul className="mt-4 space-y-2">
              {(awards ?? []).map((a) => (
                <li key={a.id} className="card flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm">
                    <span className="font-semibold text-navy-950">{a.title}</span>
                    <span className="block text-xs text-navy-700/60">
                      {formatDate(a.awarded_on)}{a.note && ` · ${a.note}`}
                    </span>
                    {(a.certificate_no || a.verify_code) && (
                      <span className="block text-xs text-navy-700/60">
                        {a.certificate_no && <>cert <span className="font-mono">{a.certificate_no}</span></>}
                        {a.certificate_no && a.verify_code && " · "}
                        {a.verify_code && <>verify <span className="font-mono">{a.verify_code}</span></>}
                      </span>
                    )}
                    {a.file_url && (
                      <a href={a.file_url} target="_blank" rel="noreferrer" className="mt-0.5 inline-block break-all text-xs font-semibold text-gold-700 underline underline-offset-2">
                        Certificate file
                      </a>
                    )}
                  </span>
                  <form action={deleteSchoolAward}>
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
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    );
  }

  // ---- list view ----
  const editing = edit ? (students ?? []).find((s) => s.id === edit) : null;
  // Prefill from an accepted application
  let prefill: { user_id?: string; programme_id?: number | null; intake_id?: number | null; application_id?: number } = {};
  if (enrol) {
    const { data: app } = await sb.from("school_applications").select("*").eq("id", enrol).maybeSingle();
    if (app) {
      const prof = app.applicant_id
        ? profiles?.find((p) => p.id === app.applicant_id)
        : profiles?.find((p) => p.email?.toLowerCase() === app.email?.toLowerCase());
      prefill = {
        user_id: prof?.id,
        programme_id: app.programme_id,
        intake_id: app.intake_id,
        application_id: app.id,
      };
    }
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertStudent} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {editing ? "Edit student" : "Enrol student"}
        </h2>
        {editing && <input type="hidden" name="id" value={String(editing.id)} />}
        {prefill.application_id && (
          <input type="hidden" name="application_id" value={prefill.application_id} />
        )}
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-navy-700">Portal account *</span>
          <select name="user_id" required defaultValue={editing?.user_id ?? prefill.user_id ?? ""} className={inputCls}>
            <option value="">— select member —</option>
            {(profiles ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name || p.email} {p.full_name ? `(${p.email})` : ""}
              </option>
            ))}
          </select>
        </label>
        <select name="programme_id" defaultValue={String(editing?.programme_id ?? prefill.programme_id ?? "")} className={inputCls}>
          <option value="">— Programme —</option>
          {(programmes ?? []).map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
        <select name="intake_id" defaultValue={String(editing?.intake_id ?? prefill.intake_id ?? "")} className={inputCls}>
          <option value="">— Intake —</option>
          {(intakes ?? []).map((i) => (
            <option key={i.id} value={i.id}>{i.label}</option>
          ))}
        </select>
        <input name="student_number" placeholder="Student number (e.g. GSOM-2026-001)" defaultValue={String(editing?.student_number ?? "")} className={inputCls} />
        <div className="grid grid-cols-2 gap-3">
          <select name="status" defaultValue={String(editing?.status ?? "active")} className={inputCls}>
            <option value="active">Active</option>
            <option value="deferred">Deferred</option>
            <option value="graduated">Graduated</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
          <input name="enrolled_on" type="date" defaultValue={String(editing?.enrolled_on ?? "")} className={inputCls} />
        </div>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{editing ? "Save changes" : "Enrol student"}</button>
          {editing && <Link href="/admin/school/students" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        {(students ?? []).length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No students enrolled yet — accept an application first, then enrol the applicant here.
          </div>
        )}
        {(students ?? []).map((s) => {
          const p = person(s.user_id);
          return (
            <div key={s.id} className="card flex items-start justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-950">{p?.full_name || p?.email || s.user_id.slice(0, 8)}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[s.status]}`}>{s.status}</span>
                  {s.student_number && (
                    <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs text-navy-600">{s.student_number}</span>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-navy-700/80">
                  {progName(s.programme_id)} · {intakeName(s.intake_id)} · enrolled {formatDate(s.enrolled_on)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Link href={`/admin/school/students?student=${s.id}`} className="text-xs font-semibold text-gold-700 hover:underline">
                  Manage
                </Link>
                <Link href={`/admin/school/students?edit=${s.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                  Edit
                </Link>
                <form action={deleteStudent}>
                  <input type="hidden" name="id" value={s.id} />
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
          );
        })}
      </div>
    </div>
  );
}
