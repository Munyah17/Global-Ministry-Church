import { NextResponse } from "next/server";
import { adminRoleFromProfile, setAdminCookie } from "@/lib/auth";
import { mustChangePassword } from "@/lib/password-change";
import { createServerSupabase, createServiceSupabase, serviceConfigured } from "@/lib/supabase";

function safeAdminTarget(requestUrl: string) {
  const requested = new URL(requestUrl).searchParams.get("next") ?? "/admin";
  return requested.startsWith("/admin") && !requested.startsWith("//") ? requested : "/admin";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const portalRedirect = (path: string) => NextResponse.redirect(new URL(path, url.origin));

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return portalRedirect("/portal/login");
  const target = safeAdminTarget(request.url);
  if (mustChangePassword(user)) {
    const accessTarget = `/portal/admin-access?next=${encodeURIComponent(target)}`;
    return portalRedirect(`/portal/change-password?next=${encodeURIComponent(accessTarget)}`);
  }
  if (!serviceConfigured()) return portalRedirect("/portal");

  const { data: profile } = await createServiceSupabase()
    .from("profiles")
    .select("role, is_admin")
    .eq("id", user.id)
    .maybeSingle();
  const role = adminRoleFromProfile(profile);
  if (!role) return portalRedirect("/portal");

  await setAdminCookie(role, user.id);
  return portalRedirect(target);
}
