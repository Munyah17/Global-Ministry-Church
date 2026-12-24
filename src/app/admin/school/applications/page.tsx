import Link from "next/link";
import { decideApplication, deleteApplication } from "@/app/admin/school-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

const STATUS_STYLE: Record<string, string> = {
  submitted: "bg-gold-100 text-gold-700",
  reviewing: "bg-navy-100 text-navy-700",
  accepted: "bg-green-100 text-green-700",
  waitlisted: "bg-gold-100 text-gold-700",
  rejected: "bg-red-50 text-red-700",
};

export default async function AdminSchoolApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="school.applications.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <p className="text-sm"><Link href="/admin/school" className="font-semibold text-gold-700">← School of Ministry</Link></p>
        <h1 className="font-display mt-2 text-3xl font-bold text-navy-950">Applications</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Decide each application — the applicant checks the outcome with their reference number.
        </p>
        {serviceConfigured() ? <Manager filter={status ?? "all"} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ filter }: { filter: string }) {
  const sb = createServiceSupabase();
  let q = sb
    .from("school_applications")
    .select("*")
    .order("created_at", { ascending: false });
  if (["submitted", "reviewing", "accepted", "waitlisted", "rejected"].includes(filter)) {
    q = q.eq("status", filter);
  }
  const [{ data: apps }, { data: programmes }, { data: intakes }, { data: profiles }] =
    await Promise.all([
      q,
      sb.from("school_programmes").select("id, title"),
      sb.from("school_intakes").select("id, label"),
      sb.from("profiles").select("id, email, full_name"),
    ]);

  const progName = (id: number | null) => programmes?.find((p) => p.id === id)?.title ?? "—";
  const intakeName = (id: number | null) => intakes?.find((i) => i.id === id)?.label ?? "—";
  const profileFor = (email: string, applicantId: string | null) =>
    applicantId
      ? profiles?.find((p) => p.id === applicantId)
      : profiles?.find((p) => p.email?.toLowerCase() === email.toLowerCase());

  const FILTERS = ["all", "submitted", "reviewing", "accepted", "waitlisted", "rejected"];

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "all" ? "/admin/school/applications" : `/admin/school/applications?status=${f}`}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${
              filter === f ? "bg-navy-950 text-white" : "bg-navy-100 text-navy-700 hover:bg-navy-200"
            }`}
          >
            {f}
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-5">
        {(apps ?? []).length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No applications.</div>
        )}
        {(apps ?? []).map((a) => {
          const match = profileFor(a.email, a.applicant_id);
          return (
            <div key={a.id} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-navy-950">{a.full_name}</p>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[a.status]}`}>
                      {a.status}
                    </span>
                    <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs text-navy-600">
                      {a.reference}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-navy-700/70">
                    {formatDate(a.created_at)} · {a.email}
                    {a.phone && ` · ${a.phone}`}
                    {a.church && ` · ${a.church}`}
                  </p>
                  <p className="mt-1 text-sm text-navy-700/85">
                    <span className="font-semibold">{progName(a.programme_id)}</span>
                    {" — "}
                    {intakeName(a.intake_id)}
                  </p>
                  {a.statement && (
                    <p className="mt-2 whitespace-pre-wrap rounded-xl bg-navy-50 p-4 text-sm leading-relaxed text-navy-800">
                      {a.statement}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-navy-700/60">
                    {match
                      ? `Portal account: ${match.full_name || match.email}`
                      : "No portal account found for this email — ask them to register at /portal."}
                  </p>
                </div>

                <div className="w-full max-w-sm space-y-3 lg:w-80">
                  <form action={decideApplication} className="space-y-2">
                    <input type="hidden" name="id" value={a.id} />
                    {match && <input type="hidden" name="applicant_id" value={match.id} />}
                    <div className="grid grid-cols-2 gap-2">
                      <select name="status" defaultValue={a.status} className="col-span-2 rounded-xl border border-navy-200 px-3 py-2 text-sm">
                        <option value="submitted">Submitted</option>
                        <option value="reviewing">Under review</option>
                        <option value="accepted">Accept</option>
                        <option value="waitlisted">Waitlist</option>
                        <option value="rejected">Reject</option>
                      </select>
                    </div>
                    <textarea
                      name="decision_note"
                      rows={2}
                      placeholder="Note to applicant (shown with their status)"
                      defaultValue={a.decision_note ?? ""}
                      className="w-full rounded-xl border border-navy-200 px-3 py-2 text-sm"
                    />
                    <button type="submit" className="btn-primary w-full !py-2 text-xs">
                      Save decision
                    </button>
                  </form>
                  {a.status === "accepted" && match && (
                    <Link
                      href={`/admin/school/students?enrol=${a.id}`}
                      className="block rounded-xl bg-navy-950 px-4 py-2.5 text-center text-xs font-bold text-gold-400 hover:bg-navy-900"
                    >
                      Enrol as student →
                    </Link>
                  )}
                  <form action={deleteApplication}>
                    <input type="hidden" name="id" value={a.id} />
                    <ConfirmActionButton
                      title="Delete application?"
                      message={`Permanently delete the application from ${a.full_name || "this applicant"}? This cannot be undone.`}
                      confirmLabel="Delete application"
                      className="w-full text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete application
                    </ConfirmActionButton>
                  </form>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
