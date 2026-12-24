import Link from "next/link";
import {
  deleteSchoolIntake,
  deleteSchoolUpdate,
  upsertSchoolIntake,
  upsertSchoolUpdate,
} from "@/app/admin/school-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

const STATUS_STYLE: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  upcoming: "bg-gold-100 text-gold-700",
  closed: "bg-navy-100 text-navy-600",
};

export default async function AdminSchoolIntakesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; editUpdate?: string }>;
}) {
  const { edit, editUpdate } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="school.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <p className="text-sm"><Link href="/admin/school" className="font-semibold text-gold-700">← School of Ministry</Link></p>
        <h1 className="font-display mt-2 text-3xl font-bold text-navy-950">Intakes &amp; notices</h1>
        {serviceConfigured() ? (
          <Manager edit={Number(edit) || null} editUpdate={Number(editUpdate) || null} />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, editUpdate }: { edit: number | null; editUpdate: number | null }) {
  const sb = createServiceSupabase();
  const [{ data: intakes }, { data: updates }, { data: editing }, { data: editingUpdate }, { data: programmes }] =
    await Promise.all([
      sb.from("school_intakes").select("*").order("opens_on", { ascending: true, nullsFirst: false }),
      sb.from("school_updates").select("*").order("created_at", { ascending: false }),
      edit
        ? sb.from("school_intakes").select("*").eq("id", edit).maybeSingle()
        : Promise.resolve({ data: null }),
      editUpdate
        ? sb.from("school_updates").select("*").eq("id", editUpdate).maybeSingle()
        : Promise.resolve({ data: null }),
      sb.from("school_programmes").select("id, title"),
    ]);
  const i = editing as Record<string, string | number> | null;
  const u = editingUpdate as Record<string, string | number | boolean | null> | null;

  return (
    <>
      <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
        <form action={upsertSchoolIntake} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
          <h2 className="font-display text-xl font-bold text-navy-950">
            {i ? "Edit intake" : "New intake"}
          </h2>
          {i && <input type="hidden" name="id" value={String(i.id)} />}
          <input name="label" required placeholder="Label (e.g. September 2026 intake)" defaultValue={String(i?.label ?? "")} className={inputCls} />
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-navy-700">Opens<input name="opens_on" type="date" defaultValue={String(i?.opens_on ?? "")} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs font-semibold text-navy-700">Closes<input name="closes_on" type="date" defaultValue={String(i?.closes_on ?? "")} className={`${inputCls} mt-1`} /></label>
          </div>
          <input name="venue" placeholder="Venue (e.g. Online / Harare campus)" defaultValue={String(i?.venue ?? "")} className={inputCls} />
          <div className="grid grid-cols-2 gap-3">
            <select name="programme_id" defaultValue={String(i?.programme_id ?? "")} className={inputCls}>
              <option value="">— Any programme —</option>
              {(programmes ?? []).map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <input name="capacity" type="number" min="0" placeholder="Capacity (optional)" defaultValue={String(i?.capacity ?? "")} className={inputCls} />
          </div>
          <select name="status" defaultValue={String(i?.status ?? "upcoming")} className={inputCls}>
            <option value="upcoming">Upcoming</option>
            <option value="open">Open for applications</option>
            <option value="closed">Closed</option>
          </select>
          <textarea name="notes" rows={3} placeholder="Notes (orientation dates, requirements…)" defaultValue={String(i?.notes ?? "")} className={inputCls} />
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1">{i ? "Save changes" : "Create intake"}</button>
            {i && <Link href="/admin/school/intakes" className="btn-outline">Cancel</Link>}
          </div>
        </form>

        <div className="space-y-4">
          {(intakes ?? []).length === 0 && (
            <div className="card p-8 text-center text-sm text-navy-700/80">No intakes yet.</div>
          )}
          {(intakes ?? []).map((n) => (
            <div key={n.id} className="card flex items-start justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-950">{n.label}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[n.status]}`}>
                    {n.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-navy-700/70">
                  {n.opens_on ? formatDate(n.opens_on) : "TBA"}
                  {n.closes_on && ` — closes ${formatDate(n.closes_on)}`}
                  {n.venue && ` · ${n.venue}`}
                  {n.programme_id ? ` · ${(programmes ?? []).find((p) => p.id === n.programme_id)?.title ?? ""}` : ""}
                  {n.capacity != null && ` · max ${n.capacity}`}
                </p>
                {n.notes && <p className="mt-1 text-sm text-navy-700/85">{n.notes}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Link href={`/admin/school/intakes?edit=${n.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                  Edit
                </Link>
                <form action={deleteSchoolIntake}>
                  <input type="hidden" name="id" value={n.id} />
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

      <h2 className="font-display mt-12 text-2xl font-bold text-navy-950">
        Graduations &amp; school notices
      </h2>
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <form action={upsertSchoolUpdate} className="card h-fit space-y-4 p-6">
          <h3 className="font-display text-xl font-bold text-navy-950">
            {u ? "Edit notice" : "New notice"}
          </h3>
          {u && <input type="hidden" name="id" value={String(u.id)} />}
          <select name="kind" defaultValue={String(u?.kind ?? "announcement")} className={inputCls}>
            <option value="announcement">Announcement</option>
            <option value="graduation">Graduation</option>
            <option value="intake">Intake notice</option>
            <option value="venue">Venue notice</option>
          </select>
          <input name="title" required placeholder="Title (e.g. Class of 2026 graduation)" defaultValue={String(u?.title ?? "")} className={inputCls} />
          <input name="event_date" type="date" defaultValue={String(u?.event_date ?? "")} className={inputCls} />
          <textarea name="body" rows={3} placeholder="Details" defaultValue={String(u?.body ?? "")} className={inputCls} />
          <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
            <input type="checkbox" name="published" defaultChecked={u ? Boolean(u.published) : true} className="h-4 w-4 accent-gold-600" />
            Published
          </label>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1">{u ? "Save changes" : "Post notice"}</button>
            {u && <Link href="/admin/school/intakes" className="btn-outline">Cancel</Link>}
          </div>
        </form>

        <div className="space-y-4">
          {(updates ?? []).length === 0 && (
            <div className="card p-8 text-center text-sm text-navy-700/80">No notices yet.</div>
          )}
          {(updates ?? []).map((n) => (
            <div key={n.id} className="card flex items-start justify-between gap-4 p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs font-semibold uppercase text-navy-700">{n.kind}</span>
                  <p className="font-semibold text-navy-950">{n.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${n.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                    {n.published ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-navy-700/70">
                  {n.event_date ? formatDate(n.event_date) : "No date"}
                </p>
                {n.body && <p className="mt-1 text-sm text-navy-700/85">{n.body}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Link href={`/admin/school/intakes?editUpdate=${n.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                  Edit
                </Link>
                <form action={deleteSchoolUpdate}>
                  <input type="hidden" name="id" value={n.id} />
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
