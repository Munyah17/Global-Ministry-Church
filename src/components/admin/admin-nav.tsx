import { AdminNavClient } from "@/components/admin/admin-nav-client";
import { adminSession, type AdminRole } from "@/lib/auth";
import { roleBasePermissions } from "@/lib/rbac";

export async function AdminNav({ role }: { role?: AdminRole }) {
  const session = await adminSession();
  const effectiveRole = session?.role ?? role ?? "admin";
  const permissions = session?.permissions ?? roleBasePermissions(effectiveRole);
  return <AdminNavClient role={effectiveRole} permissions={permissions} />;
}
