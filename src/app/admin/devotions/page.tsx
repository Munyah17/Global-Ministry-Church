import Link from "next/link";
import { deleteDevotion, upsertDevotion } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminDevotionsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; f?: string }>;
}) {
  const { edit, f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="devotions.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Daily devotions</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          One devotion per date — the latest published one leads the Daily Devotion page.
        </p>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} filter={f ?? "all"} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, filter }: { edit: number | null; filter: string }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("devotions").select("*").order("devotion_date", { ascending: false }),
    edit ? sb.from("devotions").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const shown = (rows ?? []).filter((d) =>
    filter === "published" ? d.published : filter === "draft" ? !d.published : true
  );
  const e = editing as Record<string, string | number | boolean> | null;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertDevotion} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit devotion" : "New devotion"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="devotion_date" type="date" required defaultValue={String(e?.devotion_date ?? "")} className={inputCls} />
        <input name="title" required placeholder="Title" defaultValue={String(e?.title ?? "")} className={inputCls} />
        <input name="scripture" placeholder="Scripture (e.g. Psalm 91:1-2 — text or reference)" defaultValue={String(e?.scripture ?? "")} className={inputCls} />
        <textarea name="body" rows={6} placeholder="The word for the day…" defaultValue={String(e?.body ?? "")} className={inputCls} />
        <textarea name="prayer_points" rows={4} placeholder="Prayer points (one per line)" defaultValue={String(e?.prayer_points ?? "")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Publish devotion"}</button>
          {e && <Link href="/admin/devotions" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/devotions"
          current={filter}
          options={[["all", "All"], ["published", "Published"], ["draft", "Drafts"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No devotions yet.</div>
        )}
        {shown.map((d) => (
          <div key={d.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-navy-950">{d.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${d.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {d.published ? "Published" : "Draft"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-700/70">{formatDate(d.devotion_date)}</p>
              {d.scripture && <p className="mt-1 text-sm italic text-navy-700/85">{d.scripture}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/devotions?edit=${d.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteDevotion}>
                <input type="hidden" name="id" value={d.id} />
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
