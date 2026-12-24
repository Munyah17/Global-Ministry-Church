import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

function formatAuditTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

type AuditRow = {
  id: number;
  actor_subject: string;
  actor_role: string;
  action: string;
  entity: string;
  entity_id: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ entity?: string }>;
}) {
  const { entity } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="users.audit.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Audit log</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Sensitive administration actions across staff, finance, school, content and settings.
        </p>
        {serviceConfigured() ? <AuditTable entity={entity ?? "all"} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function AuditTable({ entity }: { entity: string }) {
  let query = createServiceSupabase()
    .from("admin_audit_log")
    .select("id,actor_subject,actor_role,action,entity,entity_id,summary,metadata,created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (entity !== "all") query = query.eq("entity", entity);
  const { data, error } = await query;

  if (error) {
    return (
      <div className="card mt-8 p-8 text-sm leading-relaxed text-navy-700/85">
        The audit table is not available yet. Apply schema v6 from
        <code className="mx-1 font-mono text-xs">supabase/schema.sql</code>
        to the Supabase project, then reload this page.
      </div>
    );
  }

  const rows = (data ?? []) as AuditRow[];
  const entities = [...new Set(rows.map((row) => row.entity))].sort();

  return (
    <div className="mt-8">
      <FilterPills
        base="/admin/audit"
        param="entity"
        current={entity}
        options={[["all", "All"], ...entities.map((value): [string, string] => [value, value.replaceAll("_", " ")])]}
      />
      {rows.length === 0 ? (
        <div className="card mt-4 p-10 text-center text-sm text-navy-700/80">
          No audit events recorded yet.
        </div>
      ) : (
        <div className="card mt-4 overflow-x-auto p-0">
          <table className="w-full min-w-190 text-left text-sm">
            <thead className="border-b border-navy-100 bg-navy-50/70 text-xs uppercase tracking-wider text-navy-600">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {rows.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-navy-700/75">{formatAuditTime(row.created_at)}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-navy-950">{row.actor_role}</p>
                    <p className="max-w-44 truncate font-mono text-xs text-navy-700/60" title={row.actor_subject}>
                      {row.actor_subject}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-semibold capitalize text-navy-900">{row.action.replaceAll("_", " ")}</td>
                  <td className="px-4 py-3">
                    <p className="capitalize text-navy-900">{row.entity.replaceAll("_", " ")}</p>
                    {row.entity_id && <p className="max-w-36 truncate font-mono text-xs text-navy-700/55">{row.entity_id}</p>}
                  </td>
                  <td className="max-w-md px-4 py-3 text-navy-800">
                    {row.summary || "—"}
                    {Object.keys(row.metadata ?? {}).length > 0 && (
                      <p className="mt-1 truncate font-mono text-xs text-navy-700/55">
                        {JSON.stringify(row.metadata)}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
