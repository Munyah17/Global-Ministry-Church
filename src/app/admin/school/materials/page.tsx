import Link from "next/link";
import { deleteSchoolMaterial, upsertSchoolMaterial } from "@/app/admin/school-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminSchoolMaterialsPage({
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
        <h1 className="font-display mt-2 text-3xl font-bold text-navy-950">Materials &amp; notes</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Study notes and links visible to enrolled members in the student portal.
        </p>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit }: { edit: number | null }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: programmes }, { data: modules }, { data: editing }] =
    await Promise.all([
      sb.from("school_materials").select("*").order("created_at", { ascending: false }),
      sb.from("school_programmes").select("id, title"),
      sb.from("school_modules").select("id, programme_id, title"),
      edit
        ? sb.from("school_materials").select("*").eq("id", edit).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
  const e = editing as Record<string, string | number | boolean | null> | null;
  const progName = (id: number | null) => programmes?.find((p) => p.id === id)?.title ?? "";
  const modName = (id: number | null) => modules?.find((m) => m.id === id)?.title ?? "";

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertSchoolMaterial} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit material" : "New material"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="title" required placeholder="Title" defaultValue={String(e?.title ?? "")} className={inputCls} />
        <select name="kind" defaultValue={String(e?.kind ?? "note")} className={inputCls}>
          <option value="note">Study note</option>
          <option value="book">Book / textbook</option>
          <option value="link">Link</option>
          <option value="document">Document / file</option>
        </select>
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
        <input name="url" type="url" placeholder="URL (for links/documents)" defaultValue={String(e?.url ?? "")} className={inputCls} />
        <textarea name="body" rows={5} placeholder="Note text (for study notes)" defaultValue={String(e?.body ?? "")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="required" defaultChecked={e ? Boolean(e.required) : false} className="h-4 w-4 accent-gold-600" />
          Required reading / purchase
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
          Published
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Save material"}</button>
          {e && <Link href="/admin/school/materials" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        {(rows ?? []).length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No materials yet.</div>
        )}
        {(rows ?? []).map((m) => (
          <div key={m.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs font-semibold uppercase text-navy-700">{m.kind}</span>
                {m.required && (
                  <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-gold-700">required</span>
                )}
                <p className="font-semibold text-navy-950">{m.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {m.published ? "Published" : "Draft"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {[progName(m.programme_id), modName(m.module_id)].filter(Boolean).join(" → ") || "All programmes"}
              </p>
              {m.body && <p className="mt-1 line-clamp-2 text-sm text-navy-700/85">{m.body}</p>}
              {m.url && <p className="mt-1 break-all text-xs text-gold-700">{m.url}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/school/materials?edit=${m.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteSchoolMaterial}>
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
