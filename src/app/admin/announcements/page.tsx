import Link from "next/link";
import { deleteAnnouncement, upsertAnnouncement } from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export default async function AnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; edit?: string }>;
}) {
  const { f, edit } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="announcements.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Announcements</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Shown to members in their portal dashboard.
        </p>
        {serviceConfigured() ? <AnnouncementsManager filter={f ?? "all"} edit={edit} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function AnnouncementsManager({ filter, edit }: { filter: string; edit?: string }) {
  const sb = createServiceSupabase();
  const { data: items } = await sb
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });

  const cutoff = filter === "week" ? 7 : filter === "month" ? 30 : 0;
  const shown = (items ?? []).filter(
    (a) => !cutoff || new Date().getTime() - new Date(a.created_at).getTime() < cutoff * 86400000
  );
  const editing = (items ?? []).find((a) => String(a.id) === String(edit ?? ""));

  const inputCls =
    "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
      <form key={editing?.id ?? "new"} action={upsertAnnouncement} id="new" className="card h-fit scroll-mt-28 space-y-4 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-navy-950">
            {editing ? "Edit announcement" : "New announcement"}
          </h2>
          {editing && (
            <Link href="/admin/announcements#new" className="text-xs font-semibold text-navy-600 hover:text-gold-700">
              Cancel
            </Link>
          )}
        </div>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <input name="title" required placeholder="Title" defaultValue={editing?.title ?? ""} className={inputCls} />
        <textarea name="body" rows={5} placeholder="Message to all members…" defaultValue={editing?.body ?? ""} className={inputCls} />
        <button type="submit" className="btn-primary w-full">{editing ? "Save changes" : "Publish"}</button>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/announcements"
          current={filter}
          options={[["all", "All"], ["week", "Last 7 days"], ["month", "Last 30 days"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No announcements yet.</div>
        )}
        {shown.map((a) => (
          <div key={a.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <p className="font-semibold text-navy-950">{a.title}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-navy-700/85">{a.body}</p>
              <p className="mt-2 text-xs text-navy-700/55">{formatDate(a.created_at)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/announcements?edit=${a.id}#new`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteAnnouncement}>
                <input type="hidden" name="id" value={a.id} />
                <ConfirmActionButton
                  title="Delete announcement?"
                  message={`Delete “${a.title}”? Members will no longer see it.`}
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
