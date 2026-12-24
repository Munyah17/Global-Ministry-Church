import Link from "next/link";
import { deleteSetting, upsertSetting } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { isManagedSiteSetting } from "@/lib/protected-settings";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="site.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Site settings</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Key/value configuration for legacy miscellaneous settings. Website content, hero slides
          and giving settings are managed in their dedicated validated sections instead.
        </p>
        {serviceConfigured() ? <Manager edit={edit ?? null} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit }: { edit: string | null }) {
  const sb = createServiceSupabase();
  const [{ data: rawRows }, { data: rawEditing }] = await Promise.all([
    sb.from("site_settings").select("*").order("key"),
    edit ? sb.from("site_settings").select("*").eq("key", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const rows = (rawRows ?? []).filter((s) => !isManagedSiteSetting(s.key));
  const editing = rawEditing && !isManagedSiteSetting(rawEditing.key) ? rawEditing : null;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertSetting} className="card h-fit space-y-4 p-6">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {editing ? "Edit setting" : "New setting"}
        </h2>
        <input
          name="key"
          required
          placeholder="Key (e.g. livestream_url)"
          defaultValue={editing?.key ?? ""}
          readOnly={!!editing}
          className={`${inputCls} ${editing ? "bg-navy-50 text-navy-600" : ""}`}
        />
        <textarea name="value" rows={3} placeholder="Value" defaultValue={editing?.value ?? ""} className={inputCls} />
        <input name="description" placeholder="What is this for?" defaultValue={editing?.description ?? ""} className={inputCls} />
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{editing ? "Save changes" : "Save setting"}</button>
          {editing && <Link href="/admin/settings" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        {rows.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">No settings stored yet.</div>
        )}
        {rows.map((s) => (
          <div key={s.key} className="card flex items-start justify-between gap-4 p-5">
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold text-navy-950">{s.key}</p>
              <p className="mt-0.5 break-all text-sm text-navy-700/85">{s.value || "—"}</p>
              <p className="mt-1 text-xs text-navy-700/60">
                {s.description && `${s.description} · `}updated {formatDate(s.updated_at)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/settings?edit=${encodeURIComponent(s.key)}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteSetting}>
                <input type="hidden" name="key" value={s.key} />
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
