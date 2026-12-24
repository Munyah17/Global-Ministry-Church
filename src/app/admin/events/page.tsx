import Link from "next/link";
import { deleteEvent, upsertEvent } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; f?: string }>;
}) {
  const { edit, f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="events.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Events</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Dated events — published ones appear on the home page and News &amp; Events.
        </p>
        {serviceConfigured() ? (
          <EventsManager edit={Number(edit) || null} filter={f ?? "all"} />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function EventsManager({ edit, filter }: { edit: number | null; filter: string }) {
  const sb = createServiceSupabase();
  const [{ data: all }, { data: editing }] = await Promise.all([
    sb.from("events").select("*").order("event_date", { ascending: true }),
    edit ? sb.from("events").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const e = editing as Record<string, string | number | boolean> | null;
  const today = new Date().toISOString().slice(0, 10);
  const events = (all ?? []).filter((ev) =>
    filter === "past" ? ev.event_date < today : filter === "upcoming" ? ev.event_date >= today : true
  );
  const pills = [
    ["all", "All"],
    ["upcoming", "Upcoming"],
    ["past", "Past"],
  ];

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertEvent} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {e ? "Edit event" : "New event"}
        </h2>
        {e && <input type="hidden" name="id" value={String(e.id)} />}
        <input name="title" required placeholder="Event title" defaultValue={String(e?.title ?? "")} className={inputCls} />
        <div className="grid grid-cols-3 gap-3">
          <input name="event_date" type="date" required defaultValue={String(e?.event_date ?? "")} className={inputCls} />
          <input name="start_time" placeholder="Start (e.g. 9:00 AM)" defaultValue={String(e?.start_time ?? "")} className={inputCls} />
          <input name="end_time" placeholder="End" defaultValue={String(e?.end_time ?? "")} className={inputCls} />
        </div>
        <input name="location" placeholder="Location" defaultValue={String(e?.location ?? "")} className={inputCls} />
        <input name="image_url" type="url" placeholder="Image URL (optional)" defaultValue={String(e?.image_url ?? "")} className={inputCls} />
        <textarea name="description" rows={4} placeholder="Description" defaultValue={String(e?.description ?? "")} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="published" defaultChecked={e ? Boolean(e.published) : false} className="h-4 w-4 accent-gold-600" />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{e ? "Save changes" : "Create event"}</button>
          {e && <Link href="/admin/events" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        <div className="flex gap-2">
          {pills.map(([key, label]) => (
            <Link
              key={key}
              href={`/admin/events?f=${key}`}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                filter === key ? "bg-navy-950 text-white" : "bg-navy-100 text-navy-700 hover:bg-navy-200"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
        {events.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            {filter === "all" ? "No events yet." : `No ${filter} events.`}
          </div>
        )}
        {events.map((ev) => (
          <div key={ev.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-navy-950">{ev.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ev.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {ev.published ? "Published" : "Draft"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-700/70">
                {formatDate(ev.event_date)}
                {ev.start_time && ` · ${ev.start_time}`}
                {ev.end_time && `–${ev.end_time}`}
                {ev.location && ` · ${ev.location}`}
              </p>
              {ev.description && <p className="mt-1 text-sm text-navy-700/85">{ev.description}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/events?edit=${ev.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deleteEvent}>
                <input type="hidden" name="id" value={ev.id} />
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
