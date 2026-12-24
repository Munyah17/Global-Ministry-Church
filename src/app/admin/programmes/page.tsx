import Link from "next/link";
import { deleteProgramme, upsertProgramme } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminProgrammesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; f?: string }>;
}) {
  const { edit, f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="programmes.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Programmes</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Recurring services and weekly schedule — shown in the home-page service strip.
        </p>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} filter={f ?? "all"} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, filter }: { edit: number | null; filter: string }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("programmes").select("*").order("sort_order").order("title"),
    edit ? sb.from("programmes").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const shown = (rows ?? []).filter((p) =>
    filter === "published" ? p.published : filter === "hidden" ? !p.published : true
  );

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertProgramme} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {editing ? "Edit programme" : "New programme"}
        </h2>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <input name="title" required placeholder="Name (e.g. Sunday Celebration Service)" defaultValue={editing?.title ?? ""} className={inputCls} />
        <div className="grid grid-cols-2 gap-3">
          <input name="day_label" placeholder="Day (e.g. Sundays)" defaultValue={editing?.day_label ?? ""} className={inputCls} />
          <input name="time_label" placeholder="Time (e.g. 9:00 AM)" defaultValue={editing?.time_label ?? ""} className={inputCls} />
        </div>
        <textarea name="description" rows={3} placeholder="Description (optional)" defaultValue={editing?.description ?? ""} className={inputCls} />
        <input name="sort_order" type="number" placeholder="Sort order (0 first)" defaultValue={editing?.sort_order ?? 0} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={editing ? editing.published : true} className="h-4 w-4 accent-gold-600" />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{editing ? "Save changes" : "Create programme"}</button>
          {editing && <Link href="/admin/programmes" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/programmes"
          current={filter}
          options={[["all", "All"], ["published", "Published"], ["hidden", "Hidden"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No programmes yet.</div>
        )}
        {shown.map((p) => (
          <div key={p.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-navy-950">{p.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {p.published ? "Published" : "Hidden"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {[p.day_label, p.time_label].filter(Boolean).join(" · ") || "—"}
              </p>
              {p.description && <p className="mt-1 text-sm text-navy-700/85">{p.description}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/programmes?edit=${p.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteProgramme}>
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
        ))}
      </div>
    </div>
  );
}
