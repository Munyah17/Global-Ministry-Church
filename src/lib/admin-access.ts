import { adminSession, type AdminSession } from "@/lib/auth";
import { hasPermission, type Permission } from "@/lib/rbac";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export async function requireAdminPermission(permission: Permission): Promise<{
  session: AdminSession;
  sb: ReturnType<typeof createServiceSupabase>;
}> {
  const session = await adminSession();
  if (!session || !hasPermission(session, permission)) throw new Error("Unauthorised");
  if (!serviceConfigured()) throw new Error("Supabase service key not configured");
  return { session, sb: createServiceSupabase() };
}

export async function adminHasPermission(permission: Permission): Promise<boolean> {
  return hasPermission(await adminSession(), permission);
}
