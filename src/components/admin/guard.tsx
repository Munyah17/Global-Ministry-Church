import { redirect } from "next/navigation";
import { adminRole, roleAtLeast, type AdminRole } from "@/lib/auth";

export async function AdminGuard({
  children,
  min = "editor",
}: {
  children: React.ReactNode;
  /** Minimum role required to view the section. Default: any staff role. */
  min?: AdminRole;
}) {
  const role = await adminRole();
  if (!role) redirect("/admin/login");
  if (!roleAtLeast(role, min)) {
    return (
      <div className="container-site flex min-h-[50vh] items-center justify-center py-16">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-navy-950">
            {min === "super_admin" ? "Super admin required" : "Full admin required"}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-navy-700/85">
            Your staff role ({role}) doesn&apos;t include access to this section.{" "}
            {min === "super_admin"
              ? "Only the super admin account can open it — the shared admin passcode grants admin, not super admin, access."
              : "Ask a site administrator to change your role, or sign in with an authorised admin account."}
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
