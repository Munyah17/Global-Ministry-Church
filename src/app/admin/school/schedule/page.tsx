import Link from "next/link";
import { deleteSchoolSession, upsertSchoolSession } from "@/app/admin/school-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

/** ISO timestamptz → datetime-local input value (server-local time). */
function toLocalInput(iso: unknown) {
  if (!iso || typeof iso !== "string") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtWhen(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function AdminSchoolSchedulePage({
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
        <h1 className="font-display mt-2 text-3xl font-bold text-navy-950">Class schedule</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Timetable sessions — enrolled students see their programme&apos;s classes in the portal.
        </p>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit }: { edit: number | null }) {
  const sb = createServiceSupabase();
  const [{ data: rows, error }, { data: programmes }, { data: modules }, { data: editing }] =
    await Promise.all([
      sb.from("school_sessions").select("*").order("starts_at", { ascending: false }),
      sb.from("school_programmes").select("id, title"),
      sb.from("school_modules").select("id, programme_id, title"),
      edit
        ? sb.from("school_sessions").select("*").eq("id", edit).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  if (error) {
    return (
      <div className="card mt-8 p-8 text-sm text-navy-700/85">
        The <code className="font-mono text-xs">school_sessions</code> table isn&apos;t available yet —
        apply schema v5 (see <code className="font-mono text-xs">supabase/schema.sql</code>) to enable scheduling.
      </div>
    );
  }

  const e = editing as Record<string, string | number | boolean | null> | null;
  const progName = (id: number | null) => programmes?.find((p) => p.id === id)?.title ?? "";
  const modName = (id: number | null) => modules?.find((m) => m.id === id)?.title ?? "";

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertSchoolSession} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit session" : "New session"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="title" required placeholder="Title (e.g. Module 2 lecture)" defaultValue={String(e?.title ?? "")} className={inputCls} />
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-navy-700">
            Starts *
            <input name="starts_at" type="datetime-local" required defaultValue={toLocalInput(e?.starts_at)} className={`${inputCls} mt-1`} />
          </label>
          <label className="block text-xs font-semibold text-navy-700">
            Ends
            <input name="ends_at" type="datetime-local" defaultValue={toLocalInput(e?.ends_at)} className={`${inputCls} mt-1`} />
          </label>
        </div>
        <select name="programme_id" defaultValue={String(e?.programme_id ?? "")} className={inputCls}>
          <option value="">— All programmes —</option>
          {(programmes ?? []).map((p) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
        <select name="module_id" defaultValue={String(e?.module_id ?? "")} className={inputCls}>
          <option value="">— Module (optional) —</option>
          {(modules ?? []).map((m) => (
            <option key={m.id} value={m.id}>
              {progName(m.programme_id)} → {m.title}
            </option>
          ))}
        </select>
        <input name="venue" placeholder="Venue (e.g. Harare campus / Online)" defaultValue={String(e?.venue ?? "")} className={inputCls} />
        <input name="meeting_url" type="url" placeholder="Meeting URL (Zoom/Teams, optional)" defaultValue={String(e?.meeting_url ?? "")} className={inputCls} />
        <textarea name="description" rows={3} placeholder="Description (optional)" defaultValue={String(e?.description ?? "")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
          Published
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Add session"}</button>
          {e && <Link href="/admin/school/schedule" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        {(rows ?? []).length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No sessions scheduled yet.</div>
        )}
        {(rows ?? []).map((s) => (
          <div key={s.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-navy-950">{s.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {s.published ? "Published" : "Draft"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {fmtWhen(s.starts_at)}{s.ends_at && ` — ${fmtWhen(s.ends_at)}`}
              </p>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {[progName(s.programme_id) || "All programmes", modName(s.module_id), s.venue].filter(Boolean).join(" · ")}
              </p>
              {s.meeting_url && <p className="mt-1 break-all text-xs text-gold-700">{s.meeting_url}</p>}
              {s.description && <p className="mt-1 line-clamp-2 text-sm text-navy-700/85">{s.description}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/school/schedule?edit=${s.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteSchoolSession}>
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
