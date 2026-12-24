import Link from "next/link";
import { deleteDepartment, upsertDepartment } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { getAdminDepartments, MAX_DEPARTMENTS } from "@/lib/departments";
import { serviceConfigured } from "@/lib/supabase";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminDepartmentsPage({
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
        <h1 className="font-display text-3xl font-bold text-navy-950">Departments</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Ministry departments and their head &amp; deputy assignments, shown on the Departments
          and About pages. Separate multiple deputies with an ampersand — e.g.{" "}
          <em>Teacher Faith &amp; Prophetess Vivienne</em>. Because this is the public-facing
          roster, only the super admin can change it.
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
  const departments = await getAdminDepartments();
  const editing = departments.find((d) => d.id === edit) ?? null;
  const shown = departments.filter((d) =>
    filter === "published" ? d.published : filter === "hidden" ? !d.published : true
  );

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertDepartment} id="new" className="card h-fit scroll-mt-28 space-y-4 p-6">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {editing ? "Edit department" : "New department"}
        </h2>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <input
          name="name"
          required
          placeholder="Department name (e.g. Education / GSOM)"
          defaultValue={editing?.name ?? ""}
          className={inputCls}
        />
        <input
          name="head"
          placeholder="Head of department"
          defaultValue={editing?.head ?? ""}
          className={inputCls}
        />
        <input
          name="deputy"
          placeholder="Deputies — separate with & (optional)"
          defaultValue={editing?.deputy ?? ""}
          className={inputCls}
        />
        <input
          name="sort_order"
          type="number"
          placeholder="Display order (0 = first)"
          defaultValue={String(editing?.sort ?? "0")}
          className={inputCls}
        />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input
            type="checkbox"
            name="published"
            defaultChecked={editing ? editing.published : true}
            className="h-4 w-4 accent-gold-600"
          />
          Published (visible on the site)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">
            {editing ? "Save changes" : "Add department"}
          </button>
          {editing && (
            <Link href="/admin/departments" className="btn-outline">
              Cancel
            </Link>
          )}
        </div>
        <p className="text-xs text-navy-700/70">
          Up to {MAX_DEPARTMENTS} departments. Photos are matched automatically by name from the
          leadership portraits.
        </p>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/departments"
          current={filter}
          options={[
            ["all", "All"],
            ["published", "Published"],
            ["hidden", "Hidden"],
          ]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No departments in this view.
          </div>
        )}
        {shown.map((d) => (
          <div key={d.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-navy-950">{d.name}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    d.published ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"
                  }`}
                >
                  {d.published ? "Published" : "Hidden"}
                </span>
              </div>
              <p className="mt-1 text-sm text-navy-700/85">
                <span className="font-semibold text-gold-700">Head:</span> {d.head || "—"}
              </p>
              {d.deputy && (
                <p className="text-sm text-navy-700/85">
                  <span className="font-semibold text-navy-600">Deputy:</span> {d.deputy}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link
                href={`/admin/departments?edit=${d.id}`}
                className="text-xs font-semibold text-navy-600 hover:text-gold-700"
              >
                Edit
              </Link>
              <form action={deleteDepartment}>
                <input type="hidden" name="id" value={d.id} />
                <ConfirmActionButton
                  title="Delete department?"
                  message={`Delete ${d.name}? This cannot be undone.`}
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
