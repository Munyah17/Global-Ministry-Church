import { redirect } from "next/navigation";
import { adminRole, adminSession, roleAtLeast, type AdminRole } from "@/lib/auth";
import { hasPermission, permissionLabel, type Permission } from "@/lib/rbac";

export async function AdminGuard({
  children,
  min = "editor",
  permission,
}: {
  children: React.ReactNode;
  min?: AdminRole;
  permission?: Permission;
}) {
  const session = await adminSession();
  const role = session?.role ?? (await adminRole());
  if (!role) redirect("/admin/login");
  const allowed = permission ? hasPermission(session, permission) : roleAtLeast(role, min);
  if (!allowed) {
    return (
      <div className="container-site flex min-h-[50vh] items-center justify-center py-16">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-navy-950">Access not included</h1>
          <p className="mt-3 text-sm leading-relaxed text-navy-700/85">
            Your staff role ({role.replaceAll("_", " ")}) doesn&apos;t include
            {permission ? ` “${permissionLabel(permission)}”` : " access to this section"}.
            Ask a super admin to review your role or permission overrides if you need this area.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
