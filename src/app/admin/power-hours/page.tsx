import Link from "next/link";
import { deletePowerHour, upsertPowerHour } from "@/app/admin/manage-actions";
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

export default async function AdminPowerHoursPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; f?: string }>;
}) {
  const { edit, f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="power_hours.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Power Hour</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Monday sessions (8:00–9:00 PM) — posters and audio now; add a video URL when ready.
        </p>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} filter={f ?? "all"} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, filter }: { edit: number | null; filter: string }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("power_hours").select("*").order("session_date", { ascending: false }),
    edit ? sb.from("power_hours").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const shown = (rows ?? []).filter((s) =>
    filter === "audio" ? Boolean(s.audio_url) : filter === "video" ? Boolean(s.video_url) : true
  );
  const e = editing as Record<string, string | number | boolean> | null;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertPowerHour} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit session" : "New session"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="title" required placeholder="Session title" defaultValue={String(e?.title ?? "")} className={inputCls} />
        <input name="session_date" type="date" required defaultValue={String(e?.session_date ?? "")} className={inputCls} />
        <input name="speaker" placeholder="Speaker (optional)" defaultValue={String(e?.speaker ?? "")} className={inputCls} />
        <textarea name="description" rows={3} placeholder="What was taught…" defaultValue={String(e?.description ?? "")} className={inputCls} />
        <input name="poster_url" type="url" placeholder="Poster image URL" defaultValue={String(e?.poster_url ?? "")} className={inputCls} />
        <input name="audio_url" type="url" placeholder="Audio URL (mp3, hosted file…)" defaultValue={String(e?.audio_url ?? "")} className={inputCls} />
        <input name="video_url" type="url" placeholder="Video URL (optional — coming soon)" defaultValue={String(e?.video_url ?? "")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Post session"}</button>
          {e && <Link href="/admin/power-hours" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/power-hours"
          current={filter}
          options={[["all", "All"], ["audio", "With audio"], ["video", "With video"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No sessions posted yet.</div>
        )}
        {shown.map((s) => (
          <div key={s.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-navy-950">{s.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {s.published ? "Published" : "Draft"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {formatDate(s.session_date)}
                {s.speaker && ` · ${s.speaker}`}
              </p>
              <p className="mt-1 flex flex-wrap gap-2 text-xs font-semibold text-navy-600">
                {s.poster_url && <span className="rounded bg-navy-50 px-2 py-0.5">poster</span>}
                {s.audio_url && <span className="rounded bg-navy-50 px-2 py-0.5">audio</span>}
                {s.video_url && <span className="rounded bg-navy-50 px-2 py-0.5">video</span>}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/power-hours?edit=${s.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deletePowerHour}>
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
        ))}
      </div>
    </div>
  );
}
