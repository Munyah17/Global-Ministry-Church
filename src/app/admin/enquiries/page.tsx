import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { getEnquiries } from "@/lib/enquiries";

export default async function EnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ f?: string }>;
}) {
  const { f } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  const filter = f ?? "all";
  const cutoff = filter === "week" ? 7 : filter === "month" ? 30 : 0;
  const enquiries = getEnquiries().filter(
    (e) => !cutoff || new Date().getTime() - new Date(e.receivedAt).getTime() < cutoff * 86400000
  );

  return (
    <AdminGuard min="admin">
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
                  <span className="ml-auto text-xs text-navy-700/60">
                    {formatDate(e.receivedAt)} · {e.emailed ? "emailed" : "saved only"}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">
                  {e.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
