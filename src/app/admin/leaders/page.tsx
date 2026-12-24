import Link from "next/link";
import { deleteLeader, upsertLeader } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminLeadersPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; f?: string }>;
}) {
  const { edit, f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard min="super_admin">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Leadership</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Profiles shown on the About page — photo, name, position and contact details.
          Because this is the public-facing team roster, only the super admin can change it.
        </p>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} filter={f ?? "all"} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, filter }: { edit: number | null; filter: string }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("leaders").select("*").order("sort_order").order("name"),
    edit ? sb.from("leaders").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const shown = (rows ?? []).filter((l) =>
    filter === "published" ? l.published : filter === "hidden" ? !l.published : true
  );
  const e = editing as Record<string, string | number | boolean> | null;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertLeader} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit profile" : "New leader"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="name" required placeholder="Full name" defaultValue={String(e?.name ?? "")} className={inputCls} />
        <input name="role" placeholder="Position / title (e.g. Founder & Visionary)" defaultValue={String(e?.role ?? "")} className={inputCls} />
        <input name="photo_url" type="url" placeholder="Photo URL (e.g. /leaders/name.jpg)" defaultValue={String(e?.photo_url ?? "")} className={inputCls} />
        <input name="contact" placeholder="Contact (phone, email or WhatsApp)" defaultValue={String(e?.contact ?? "")} className={inputCls} />
        <textarea name="bio" rows={3} placeholder="Short bio (optional)" defaultValue={String(e?.bio ?? "")} className={inputCls} />
        <input name="sort_order" type="number" placeholder="Display order (0 = first)" defaultValue={String(e?.sort_order ?? "0")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : true} className="h-4 w-4 accent-gold-600" />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Add leader"}</button>
          {e && <Link href="/admin/leaders" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/leaders"
          current={filter}
          options={[["all", "All"], ["published", "Published"], ["hidden", "Hidden"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No leaders yet — the About page falls back to the names in `src/lib/site.ts`.
          </div>
        )}
        {shown.map((l) => (
          <div key={l.id} className="card flex items-start justify-between gap-4 p-5">
            <div className="flex items-start gap-4">
              {l.photo_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={l.photo_url} alt={l.name} className="h-14 w-14 rounded-full object-cover ring-1 ring-navy-950/10" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-100 text-sm font-bold text-navy-600">
                  {l.name.slice(0, 1)}
                </span>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-950">{l.name}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${l.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                    {l.published ? "Published" : "Hidden"}
                  </span>
                </div>
                {l.role && <p className="text-xs font-bold uppercase tracking-widest text-gold-600">{l.role}</p>}
                {l.contact && <p className="mt-0.5 text-sm text-navy-700/80">{l.contact}</p>}
                {l.bio && <p className="mt-1 text-sm text-navy-700/85">{l.bio}</p>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/leaders?edit=${l.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteLeader}>
                <input type="hidden" name="id" value={l.id} />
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
