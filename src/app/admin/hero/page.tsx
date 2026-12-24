import Link from "next/link";
import { deleteHeroSlide, upsertHeroSlide } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { getAdminHeroSlides, MAX_HERO_SLIDES, type HeroSlide } from "@/lib/hero-slides";
import { serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminHeroPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; f?: string }>;
}) {
  const { edit, f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="hero.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Hero slider</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          The full-width banner slides on the homepage — up to {MAX_HERO_SLIDES} slides, each with a
          background image, title, description and up to two buttons. If no slides are published, the
          built-in defaults are shown.
        </p>
        {serviceConfigured() ? (
          <Manager edit={edit ?? ""} filter={f ?? "all"} />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, filter }: { edit: string; filter: string }) {
  const slides = await getAdminHeroSlides();
  const editing = slides.find((s) => s.id === edit) ?? null;
  const shown = slides.filter((s) =>
    filter === "published" ? s.published : filter === "hidden" ? !s.published : true
  );

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertHeroSlide} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {editing ? "Edit slide" : "New slide"}
        </h2>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <input name="title" required placeholder="Title" defaultValue={editing?.title ?? ""} className={inputCls} />
        <textarea name="description" rows={2} placeholder="Short description" defaultValue={editing?.description ?? ""} className={inputCls} />
        <input name="image" type="text" placeholder="Background image URL or path (blank = default artwork)" defaultValue={editing?.image ?? ""} className={inputCls} />
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-navy-700">Overlay darkness</p>
          <select name="overlay" defaultValue={String(editing?.overlay ?? 70)} className={inputCls}>
            <option value="35">Light — image clearly visible</option>
            <option value="55">Soft</option>
            <option value="70">Medium — default</option>
            <option value="85">Dark — maximum text contrast</option>
            <option value="95">Very dark</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input name="cta1_label" placeholder="Button 1 label" defaultValue={editing?.cta1Label ?? ""} className={inputCls} />
          <input name="cta1_href" placeholder="Button 1 link (/…)" defaultValue={editing?.cta1Href ?? ""} className={inputCls} />
          <input name="cta2_label" placeholder="Button 2 label" defaultValue={editing?.cta2Label ?? ""} className={inputCls} />
          <input name="cta2_href" placeholder="Button 2 link (/…)" defaultValue={editing?.cta2Href ?? ""} className={inputCls} />
        </div>
        <input name="sort_order" type="number" placeholder="Display order (0 = first)" defaultValue={String(editing?.sort ?? "0")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={editing ? editing.published : true} className="h-4 w-4 accent-gold-600" />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1" disabled={!editing && slides.length >= MAX_HERO_SLIDES}>
            {editing ? "Save changes" : `Add slide (${slides.length}/${MAX_HERO_SLIDES})`}
          </button>
          {editing && <Link href="/admin/hero" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/hero"
          current={filter}
          options={[["all", "All"], ["published", "Published"], ["hidden", "Hidden"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No slides here — the homepage falls back to the two built-in banners.
          </div>
        )}
        {shown.map((s: HeroSlide) => (
          <div key={s.id} className="card flex items-start justify-between gap-4 p-5">
            <div className="flex min-w-0 items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" className="h-16 w-24 shrink-0 rounded-lg object-cover ring-1 ring-navy-950/10" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-navy-950">{s.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                    {s.published ? "Published" : "Hidden"}
                  </span>
                  <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs font-semibold text-navy-600">
                    #{s.sort}
                  </span>
                </div>
                {s.description && <p className="mt-1 line-clamp-2 text-sm text-navy-700/85">{s.description}</p>}
                <p className="mt-1 text-xs text-navy-700/60">
                  {[s.cta1Label, s.cta2Label].filter(Boolean).join(" · ") || "No buttons"}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/hero?edit=${s.id}#new`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteHeroSlide}>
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
