import Link from "next/link";
import { formatDate } from "@/components/post-card";
import { TuitionPay } from "@/components/tuition-pay";
import { createServerSupabase } from "@/lib/supabase";
import { site } from "@/lib/site";

const APP_STATUS: Record<string, { label: string; cls: string }> = {
  submitted: { label: "Received", cls: "bg-navy-100 text-navy-700" },
  reviewing: { label: "Under review", cls: "bg-gold-100 text-gold-700" },
  accepted: { label: "Accepted", cls: "bg-green-100 text-green-700" },
  waitlisted: { label: "Waitlisted", cls: "bg-gold-100 text-gold-700" },
  rejected: { label: "Not accepted", cls: "bg-red-50 text-red-700" },
};

export default async function PortalSchoolPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: student }, { data: applications }] = await Promise.all([
    supabase.from("school_students").select("*").eq("user_id", user!.id).maybeSingle(),
    supabase
      .from("school_applications")
      .select("id, reference, status, decision_note, created_at, programme_id, intake_id")
      .eq("applicant_id", user!.id)
      .order("created_at", { ascending: false }),
  ]);

  let programme = null,
    intake = null,
    modules: { id: number; title: string }[] = [],
    materials: {
      id: number;
      kind: string;
      title: string;
      body: string;
      url: string;
      module_id: number | null;
    }[] = [],
    results: { id: number; label: string; grade: string; note: string; awarded_on: string; module_id: number | null }[] = [],
    awards: { id: number; title: string; note: string; awarded_on: string }[] = [],
    fees: { id: number; amount: number; method: string; status: string; note: string; reference: string; paid_on: string }[] = [];

  if (student) {
    const [prog, ink, mods, mats, res, awd, fee] = await Promise.all([
      student.programme_id
        ? supabase.from("school_programmes").select("title, year_label").eq("id", student.programme_id).maybeSingle()
        : Promise.resolve({ data: null }),
      student.intake_id
        ? supabase.from("school_intakes").select("label").eq("id", student.intake_id).maybeSingle()
        : Promise.resolve({ data: null }),
      student.programme_id
        ? supabase.from("school_modules").select("id, title").eq("programme_id", student.programme_id).order("sort_order")
        : Promise.resolve({ data: [] }),
      supabase
        .from("school_materials")
        .select("id, kind, title, body, url, module_id")
        .eq("published", true)
        .or(`programme_id.is.null,programme_id.eq.${student.programme_id ?? 0}`)
        .order("created_at", { ascending: false }),
      supabase.from("school_results").select("id, label, grade, note, awarded_on, module_id").eq("student_id", student.id).order("awarded_on", { ascending: false }),
      supabase.from("school_awards").select("id, title, note, awarded_on").eq("student_id", student.id).order("awarded_on", { ascending: false }),
      supabase.from("school_fees").select("id, amount, method, status, note, reference, paid_on").eq("student_id", student.id).order("paid_on", { ascending: false }),
    ]);
    programme = prog.data;
    intake = ink.data;
    modules = mods.data ?? [];
    materials = mats.data ?? [];
    results = res.data ?? [];
    awards = awd.data ?? [];
    fees = fee.data ?? [];
  }

  const moduleName = (id: number | null) => modules.find((m) => m.id === id)?.title ?? "";

  return (
    <div className="container-site py-10">
      <h1 className="font-display text-3xl font-bold text-navy-950">{site.school.name}</h1>
      <p className="mt-1 text-sm text-navy-700/75">Your learning profile, fees, results and notes.</p>

      {status === "success" && (
        <p className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
          Payment submitted — the school office will confirm it against your fees shortly.
        </p>
      )}
      {status === "cancelled" && (
        <p className="mt-5 rounded-xl bg-gold-100 px-4 py-3 text-sm font-medium text-navy-800">
          Checkout was cancelled — nothing was charged.
        </p>
      )}

      {!student && (
        <div className="mt-8 space-y-6">
          <div className="card max-w-2xl p-8">
            <h2 className="font-display text-xl font-bold text-navy-950">Not enrolled yet</h2>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/85">
              Once the school office accepts your application and enrols you, your programme,
              materials, results and fees will appear here.
            </p>
            <Link href="/school/apply" className="btn-primary mt-5 inline-flex">
              Apply for intake
            </Link>
          </div>
          {(applications ?? []).length > 0 && (
            <div className="max-w-2xl">
              <h2 className="font-display text-xl font-bold text-navy-950">Your applications</h2>
              <div className="mt-4 space-y-4">
                {(applications ?? []).map((a) => (
                  <ApplicationCard key={a.id} a={a} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {student && (
        <>
          <div className="card mt-8 bg-navy-950 p-7 text-white ring-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="eyebrow !text-gold-400">Enrolled student</p>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold capitalize">
                {student.status}
              </span>
            </div>
            <h2 className="font-display mt-3 text-2xl font-bold">
              {programme?.title ?? "Programme to be confirmed"}
            </h2>
            <p className="mt-1 text-sm text-white/70">
              {[programme?.year_label, intake?.label].filter(Boolean).join(" · ")}
            </p>
            <p className="mt-3 text-sm text-white/70">
              {student.student_number && <>Student number: <span className="font-mono font-semibold text-gold-300">{student.student_number}</span> · </>}
              Enrolled {formatDate(student.enrolled_on)}
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            {/* modules + materials */}
            <section>
              <h2 className="font-display text-2xl font-bold text-navy-950">Modules &amp; notes</h2>
              {modules.length > 0 && (
                <ol className="mt-4 space-y-2">
                  {modules.map((m, i) => (
                    <li key={m.id} className="card flex items-center gap-4 px-5 py-3.5">
                      <span className="font-display font-bold text-gold-600">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-sm font-semibold text-navy-900">{m.title}</span>
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-5 space-y-3">
                {materials.length === 0 && modules.length === 0 && (
                  <div className="card p-6 text-sm text-navy-700/80">
                    Course notes will appear here as they&apos;re published.
                  </div>
                )}
                {materials.map((m) => (
                  <div key={m.id} className="card p-5">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs font-semibold uppercase text-navy-700">{m.kind}</span>
                      <p className="font-semibold text-navy-950">{m.title}</p>
                    </div>
                    {moduleName(m.module_id) && (
                      <p className="mt-0.5 text-xs text-navy-700/60">{moduleName(m.module_id)}</p>
                    )}
                    {m.body && (
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">{m.body}</p>
                    )}
                    {m.url && (
                      <a href={m.url} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-sm font-semibold text-gold-700 underline underline-offset-4">
                        Open material
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <div className="space-y-10">
              {/* results & awards */}
              <section>
                <h2 className="font-display text-2xl font-bold text-navy-950">Results &amp; awards</h2>
                {results.length === 0 && awards.length === 0 ? (
                  <div className="card mt-4 p-6 text-sm text-navy-700/80">
                    No released results yet — assessments appear here once released.
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {results.map((r) => (
                      <li key={r.id} className="card flex items-center justify-between gap-3 px-5 py-4">
                        <div>
                          <p className="text-sm font-semibold text-navy-950">{r.label}</p>
                          <p className="text-xs text-navy-700/60">
                            {[moduleName(r.module_id), formatDate(r.awarded_on)].filter(Boolean).join(" · ")}
                          </p>
                          {r.note && <p className="mt-0.5 text-xs text-navy-700/80">{r.note}</p>}
                        </div>
                        {r.grade && <span className="font-display text-lg font-bold text-gold-700">{r.grade}</span>}
                      </li>
                    ))}
                    {awards.map((a) => (
                      <li key={a.id} className="card flex items-center justify-between gap-3 border-gold-500/40 bg-gold-100/40 px-5 py-4">
                        <div>
                          <p className="text-sm font-semibold text-navy-950">🏅 {a.title}</p>
                          <p className="text-xs text-navy-700/60">
                            {formatDate(a.awarded_on)}{a.note && ` · ${a.note}`}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* fees */}
              <section>
                <h2 className="font-display text-2xl font-bold text-navy-950">Tuition &amp; fees</h2>
                <div className="card mt-4 p-6">
                  <TuitionPay
                    studentId={student.id}
                    enabled={{
                      stripe: !!process.env.STRIPE_SECRET_KEY,
                      paynow: !!(process.env.PAYNOW_INTEGRATION_ID && process.env.PAYNOW_INTEGRATION_KEY),
                    }}
                  />
                </div>
                {fees.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {fees.map((f) => (
                      <li key={f.id} className="card flex items-center justify-between gap-3 px-5 py-3.5">
                        <div className="text-sm">
                          <span className="font-semibold text-navy-950">${Number(f.amount).toFixed(2)}</span>
                          <span className="ml-2 capitalize text-navy-700/80">{f.method}</span>
                          <span className="block text-xs text-navy-700/60">
                            {formatDate(f.paid_on)}{f.reference && ` · ${f.reference}`}{f.note && ` · ${f.note}`}
                          </span>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          f.status === "received" ? "bg-green-100 text-green-700" : f.status === "pending" ? "bg-gold-100 text-gold-700" : "bg-navy-100 text-navy-600"
                        }`}>
                          {f.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {(applications ?? []).length > 0 && (
            <div className="mt-12">
              <h2 className="font-display text-xl font-bold text-navy-950">Your applications</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {(applications ?? []).map((a) => (
                  <ApplicationCard key={a.id} a={a} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ApplicationCard({
  a,
}: {
  a: { id: number; reference: string; status: string; decision_note: string; created_at: string };
}) {
  const meta = APP_STATUS[a.status] ?? APP_STATUS.submitted;
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${meta.cls}`}>{meta.label}</span>
        <span className="font-mono text-xs text-navy-700/60">{a.reference}</span>
        <span className="text-xs text-navy-700/60">{formatDate(a.created_at)}</span>
      </div>
      {a.decision_note && (
        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-navy-50 p-3 text-sm text-navy-800">
          {a.decision_note}
        </p>
      )}
    </div>
  );
}
