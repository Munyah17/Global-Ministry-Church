import { updateEnquiry } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { getEnquiries } from "@/lib/enquiries";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export default async function EnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ f?: string }>;
}) {
  const { f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  const filter = f ?? "all";
  const cutoff = filter === "week" ? 7 : filter === "month" ? 30 : 0;
  const enquiries = (await getEnquiries()).filter(
    (e) => !cutoff || new Date().getTime() - new Date(e.receivedAt).getTime() < cutoff * 86400000
  );
  const { data: staffRows } = serviceConfigured()
    ? await createServiceSupabase()
        .from("profiles")
        .select("id,full_name,email,role")
        .in("role", ["editor", "admin", "super_admin"])
        .order("full_name", { ascending: true })
    : { data: [] as { id: string; full_name: string; email: string; role: string }[] };
  const staff = (staffRows ?? []) as { id: string; full_name: string; email: string; role: string }[];

  return (
    <AdminGuard permission="enquiries.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Enquiries</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Messages submitted through the contact form.
        </p>

        <div className="mt-8">
          <FilterPills
            base="/admin/enquiries"
            current={filter}
            options={[["all", "All"], ["week", "Last 7 days"], ["month", "Last 30 days"]]}
          />
        </div>
        {enquiries.length === 0 ? (
          <div className="card mt-4 p-10 text-center text-sm text-navy-700/80">
            No enquiries received yet.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {enquiries.map((e) => (
              <div key={e.id} className="card p-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <p className="font-semibold text-navy-950">{e.name}</p>
                  <a
                    href={`mailto:${e.email}`}
                    className="text-sm font-medium text-gold-700 hover:underline"
                  >
                    {e.email}
                  </a>
                  {e.phone && <span className="text-sm text-navy-700/80">{e.phone}</span>}
                  <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-semibold text-gold-700">
                    {e.subject}
                  </span>
                  <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-navy-700">
                    {e.status ?? "new"}
                  </span>
                  <span className="ml-auto text-xs text-navy-700/60">
                    {formatDate(e.receivedAt)} · {e.emailed ? "emailed" : "saved only"}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">
                  {e.message}
                </p>
                {e.storage === "file" && (
                  <p className="mt-4 rounded-xl bg-gold-100 px-4 py-2.5 text-xs font-medium text-navy-800">
                    Legacy file-based enquiry. Run <code className="font-mono">node scripts/migrate-enquiries.mjs</code> after applying schema v6 to enable workflow tracking.
                  </p>
                )}
                {e.storage !== "file" && (
                <form action={updateEnquiry} className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy-100 pt-4">
                  <input type="hidden" name="id" value={e.id} />
                  <select
                    name="status"
                    defaultValue={e.status ?? "new"}
                    className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs font-semibold text-navy-800"
                  >
                    <option value="new">New</option>
                    <option value="read">Read</option>
                    <option value="assigned">Assigned</option>
                    <option value="resolved">Resolved</option>
                    <option value="archived">Archived</option>
                  </select>
                  <select
                    name="assigned_to"
                    defaultValue={e.assignedTo ?? ""}
                    className="rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs font-semibold text-navy-800"
                  >
                    <option value="">Unassigned</option>
                    {staff.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name || person.email} ({person.role.replace("_", " ")})
                      </option>
                    ))}
                  </select>
                  <input
                    name="resolution_notes"
                    defaultValue={e.resolutionNotes ?? ""}
                    placeholder="Resolution / handoff note"
                    className="min-w-52 flex-1 rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs outline-none focus:border-gold-500"
                  />
                  <button type="submit" className="text-xs font-bold text-gold-700 hover:underline">
                    Save status
                  </button>
                </form>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
