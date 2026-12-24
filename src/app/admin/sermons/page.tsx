import Link from "next/link";
import { deleteSermon, upsertSermon } from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export default async function AdminSermonsPage({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; edit?: string }>;
}) {
  const { f, edit } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="sermons.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Sermons</h1>
        <p className="mt-1 text-sm text-navy-700/75">Publish sermons to the member portal.</p>
        {serviceConfigured() ? <SermonsManager filter={f ?? "all"} edit={edit} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function SermonsManager({ filter, edit }: { filter: string; edit?: string }) {
  const sb = createServiceSupabase();
  const { data: sermons } = await sb
    .from("sermons")
    .select("*")
    .order("sermon_date", { ascending: false });

  const thisYear = new Date().getFullYear();
  const shown = (sermons ?? []).filter((s) =>
    filter === "media"
      ? Boolean(s.media_url)
      : filter === "year"
        ? new Date(s.sermon_date).getFullYear() === thisYear
        : true
  );
  const editing = (sermons ?? []).find((s) => String(s.id) === String(edit ?? ""));

  const inputCls =
    "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
      <form key={editing?.id ?? "new"} action={upsertSermon} id="new" className="card h-fit scroll-mt-28 space-y-4 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-navy-950">
            {editing ? "Edit sermon" : "Add sermon"}
          </h2>
          {editing && (
            <Link href="/admin/sermons#new" className="text-xs font-semibold text-navy-600 hover:text-gold-700">
              Cancel
            </Link>
          )}
        </div>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <input name="title" required placeholder="Sermon title" defaultValue={editing?.title ?? ""} className={inputCls} />
        <input name="preacher" placeholder="Preacher" defaultValue={editing?.preacher ?? ""} className={inputCls} />
        <input name="sermon_date" type="date" defaultValue={editing?.sermon_date ?? ""} className={inputCls} />
        <input name="media_url" type="url" placeholder="Video/audio link (optional)" defaultValue={editing?.media_url ?? ""} className={inputCls} />
        <textarea name="notes" rows={3} placeholder="Notes / summary" defaultValue={editing?.notes ?? ""} className={inputCls} />
        <button type="submit" className="btn-primary w-full">{editing ? "Save changes" : "Publish"}</button>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/sermons"
          current={filter}
          options={[["all", "All"], ["media", "With recording"], ["year", "This year"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No sermons yet.</div>
        )}
        {shown.map((s) => (
          <div key={s.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <p className="font-semibold text-navy-950">{s.title}</p>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {s.preacher && `${s.preacher} · `}{formatDate(s.sermon_date)}
              </p>
              {s.notes && <p className="mt-1 text-sm text-navy-700/85">{s.notes}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/sermons?edit=${s.id}#new`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteSermon}>
                <input type="hidden" name="id" value={s.id} />
                <ConfirmActionButton
                  title="Delete sermon?"
                  message={`Delete “${s.title}”? This cannot be undone.`}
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
