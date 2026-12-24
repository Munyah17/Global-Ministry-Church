import Link from "next/link";
import { deleteMedia, upsertMedia } from "@/app/admin/manage-actions";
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

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; kind?: string }>;
}) {
  const { edit, kind } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="media.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Media</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Images and videos referenced by the site — paste hosted URLs (YouTube, CDN, uploads).
        </p>
        {serviceConfigured() ? (
          <Manager edit={Number(edit) || null} kind={kind === "image" || kind === "video" ? kind : "all"} />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, kind }: { edit: number | null; kind: string }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("media").select("*").order("created_at", { ascending: false }),
    edit ? sb.from("media").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const shown = (rows ?? []).filter((m) => (kind === "all" ? true : m.kind === kind));

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertMedia} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {editing ? "Edit media" : "Add media"}
        </h2>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <select name="kind" defaultValue={editing?.kind ?? "image"} className={inputCls}>
          <option value="image">Image</option>
          <option value="video">Video</option>
        </select>
        <input name="title" required placeholder="Title" defaultValue={editing?.title ?? ""} className={inputCls} />
        <input name="url" type="url" required placeholder="https://… (image or video URL)" defaultValue={editing?.url ?? ""} className={inputCls} />
        <input name="caption" placeholder="Caption / alt text" defaultValue={editing?.caption ?? ""} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={editing ? editing.published : true} className="h-4 w-4 accent-gold-600" />
          Published
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{editing ? "Save changes" : "Add media"}</button>
          {editing && <Link href="/admin/media" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/media"
          param="kind"
          current={kind}
          options={[["all", "All"], ["image", "Images"], ["video", "Videos"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No media yet.</div>
        )}
        {shown.map((m) => (
          <div key={m.id} className="card flex items-start justify-between gap-4 p-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-700">{m.kind}</span>
                <p className="font-semibold text-navy-950">{m.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {m.published ? "Published" : "Hidden"}
                </span>
              </div>
              <a href={m.url} target="_blank" rel="noreferrer" className="mt-0.5 block truncate text-xs text-gold-700 hover:underline">
                {m.url}
              </a>
              <p className="mt-1 text-xs text-navy-700/60">
                {m.caption && `${m.caption} · `}{formatDate(m.created_at)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/media?edit=${m.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteMedia}>
                <input type="hidden" name="id" value={m.id} />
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
