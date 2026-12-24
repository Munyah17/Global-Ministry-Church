import Link from "next/link";
import {
  deletePrayerPoint,
  deletePrayerRequest,
  updatePrayerRequest,
  upsertPrayerPoint,
} from "@/app/admin/manage-actions";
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

const STATUS_STYLE: Record<string, string> = {
  new: "bg-gold-100 text-gold-700",
  praying: "bg-navy-100 text-navy-700",
  answered: "bg-green-100 text-green-700",
};

export default async function AdminHealingPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; status?: string }>;
}) {
  const { edit, status } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="healing.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Healing &amp; prayer</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Prayer requests from the site, and the intercession prayer points shown on /healing.
        </p>
        {serviceConfigured() ? (
          <Manager edit={Number(edit) || null} status={status ?? "all"} />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, status }: { edit: number | null; status: string }) {
  const sb = createServiceSupabase();
  const [{ data: requests }, { data: points }, { data: editing }] = await Promise.all([
    sb.from("prayer_requests").select("*").order("created_at", { ascending: false }),
    sb.from("prayer_points").select("*").order("sort_order").order("title"),
    edit
      ? sb.from("prayer_points").select("*").eq("id", edit).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const e = editing as Record<string, string | number | boolean> | null;
  const shown = (requests ?? []).filter((r) => (status === "all" ? true : r.status === status));

  return (
    <>
      <h2 id="requests" className="font-display mt-10 scroll-mt-28 text-2xl font-bold text-navy-950">
        Prayer requests ({(requests ?? []).length})
      </h2>
      <div className="mt-4 space-y-4">
        <FilterPills
          base="/admin/healing#requests"
          param="status"
          current={status}
          options={[["all", "All"], ["new", "New"], ["praying", "Praying"], ["answered", "Answered"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No prayer requests yet.
          </div>
        )}
        {shown.map((r) => (
          <div key={r.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-950">{r.name}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status] ?? ""}`}>
                    {r.status}
                  </span>
                  {r.private && (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                      private
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-navy-700/60">
                  {formatDate(r.created_at)}
                  {r.email && ` · ${r.email}`}
                  {r.phone && ` · ${r.phone}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <form action={updatePrayerRequest} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <select name="status" defaultValue={r.status} className="rounded-lg border border-navy-200 px-2 py-1.5 text-xs">
                    <option value="new">New</option>
                    <option value="praying">Praying</option>
                    <option value="answered">Answered</option>
                  </select>
                  <button type="submit" className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                    Update
                  </button>
                </form>
                <form action={deletePrayerRequest}>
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
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap rounded-xl bg-navy-50 p-4 text-sm leading-relaxed text-navy-800">
              {r.request}
            </p>
          </div>
        ))}
      </div>

      <h2 id="points" className="font-display mt-12 scroll-mt-28 text-2xl font-bold text-navy-950">Intercession prayer points</h2>
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <form action={upsertPrayerPoint} className="card h-fit space-y-4 p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">
            {e ? "Edit prayer points" : "New prayer points"}
          </h3>
          {e && <input type="hidden" name="id" value={String(e.id)} />}
          <input name="title" required placeholder="Title (e.g. This week's points)" defaultValue={String(e?.title ?? "")} className={inputCls} />
          <textarea name="points" rows={6} placeholder="One point per line…" defaultValue={String(e?.points ?? "")} className={inputCls} />
          <input name="sort_order" type="number" placeholder="Display order (0 = first)" defaultValue={String(e?.sort_order ?? "0")} className={inputCls} />
          <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
            <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
            Published (visible on the site)
          </label>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Save points"}</button>
            {e && <Link href="/admin/healing" className="btn-outline">Cancel</Link>}
          </div>
        </form>

        <div className="space-y-4">
          {(points ?? []).length === 0 && (
            <div className="card p-8 text-center text-sm text-navy-700/80">
              No prayer points yet — the page shows defaults until you add some.
            </div>
          )}
          {(points ?? []).map((p) => (
            <div key={p.id} className="card flex items-start justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-950">{p.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                    {p.published ? "Published" : "Draft"}
                  </span>
                </div>
                {p.points && (
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-navy-700/85">
                    {p.points}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Link href={`/admin/healing?edit=${p.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                  Edit
                </Link>
                <form action={deletePrayerPoint}>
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
    </>
  );
}
