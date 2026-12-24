import Link from "next/link";
import {
  deleteSchoolModule,
  deleteSchoolProgramme,
  upsertSchoolModule,
  upsertSchoolProgramme,
} from "@/app/admin/school-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminSchoolProgrammesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="school.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <p className="text-sm"><Link href="/admin/school" className="font-semibold text-gold-700">← School of Ministry</Link></p>
        <h1 className="font-display mt-2 text-3xl font-bold text-navy-950">Programmes &amp; modules</h1>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit }: { edit: number | null }) {
  const sb = createServiceSupabase();
  const [{ data: programmes }, { data: modules }, { data: editing }] = await Promise.all([
    sb.from("school_programmes").select("*").order("sort_order").order("title"),
    sb.from("school_modules").select("*").order("sort_order").order("title"),
    edit
      ? sb.from("school_programmes").select("*").eq("id", edit).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const e = editing as Record<string, string | number | boolean> | null;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertSchoolProgramme} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit programme" : "New programme"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="title" required placeholder="Title (e.g. Certificate in Theology)" defaultValue={String(e?.title ?? "")} className={inputCls} />
        <input name="year_label" placeholder="Year label (e.g. Year 1 · Pastoral training)" defaultValue={String(e?.year_label ?? "")} className={inputCls} />
        <input name="duration_label" placeholder="Duration (e.g. 1 year)" defaultValue={String(e?.duration_label ?? "")} className={inputCls} />
        <textarea name="description" rows={3} placeholder="Description" defaultValue={String(e?.description ?? "")} className={inputCls} />
        <input name="tuition_note" placeholder="Tuition note (e.g. $50/term)" defaultValue={String(e?.tuition_note ?? "")} className={inputCls} />
        <div className="grid grid-cols-2 gap-3">
          <input name="fee_amount" type="number" step="0.01" min="0" placeholder="Fee amount (optional)" defaultValue={String(e?.fee_amount ?? "")} className={inputCls} />
          <select name="requires_programme_id" defaultValue={String(e?.requires_programme_id ?? "")} className={inputCls}>
            <option value="">— No prerequisite —</option>
            {(programmes ?? []).filter((x) => !e || x.id !== Number(e.id)).map((x) => (
              <option key={x.id} value={x.id}>Requires: {x.title}</option>
            ))}
          </select>
        </div>
        <input name="sort_order" type="number" placeholder="Display order" defaultValue={String(e?.sort_order ?? "0")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Create programme"}</button>
          {e && <Link href="/admin/school/programmes" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-5">
        {(programmes ?? []).length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No programmes yet — the /school page shows the default Certificate &amp; Diploma until
            you create them here.
          </div>
        )}
        {(programmes ?? []).map((p) => (
          <div key={p.id} className="card p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-950">{p.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                    {p.published ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-bold uppercase tracking-widest text-gold-600">
                  {p.year_label}
                  {p.duration_label && ` · ${p.duration_label}`}
                </p>
                {p.description && <p className="mt-1 text-sm text-navy-700/85">{p.description}</p>}
                {p.tuition_note && <p className="mt-1 text-sm font-semibold text-gold-700">{p.tuition_note}</p>}
                {p.fee_amount != null && <p className="mt-0.5 text-xs font-semibold text-navy-700/80">Fee: ${Number(p.fee_amount).toFixed(2)}</p>}
                {p.requires_programme_id && (
                  <p className="mt-0.5 text-xs text-navy-700/70">
                    Requires: {(programmes ?? []).find((x) => x.id === p.requires_programme_id)?.title ?? "another programme"}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Link href={`/admin/school/programmes?edit=${p.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                  Edit
                </Link>
                <form action={deleteSchoolProgramme}>
                  <input type="hidden" name="id" value={p.id} />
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

            <div className="mt-5 border-t border-navy-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-widest text-navy-500">Modules</p>
              <ul className="mt-3 space-y-2">
                {(modules ?? [])
                  .filter((m) => m.programme_id === p.id)
                  .map((m, i) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl bg-navy-50 px-4 py-2.5">
                      <span className="text-sm text-navy-900">
                        <span className="mr-2 font-bold text-gold-600">{String(i + 1).padStart(2, "0")}</span>
                        {m.title}
                        {m.summary && <span className="ml-2 text-xs text-navy-600">{m.summary}</span>}
                      </span>
                      <form action={deleteSchoolModule}>
                        <input type="hidden" name="id" value={m.id} />
                        <ConfirmActionButton
                          title="Remove module?"
                          message={`Remove “${m.title}” from this programme? This cannot be undone.`}
                          confirmLabel="Remove"
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Remove
                        </ConfirmActionButton>
                      </form>
                    </li>
                  ))}
                {(modules ?? []).filter((m) => m.programme_id === p.id).length === 0 && (
                  <li className="text-sm text-navy-700/70">No modules yet.</li>
                )}
              </ul>
              <form action={upsertSchoolModule} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="programme_id" value={p.id} />
                <input name="title" required placeholder="New module title" className={`${inputCls} flex-1 min-w-48`} />
                <input name="sort_order" type="number" placeholder="Order" className={`${inputCls} w-20`} />
                <button type="submit" className="btn-outline !px-4 !py-2 text-xs">Add module</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
