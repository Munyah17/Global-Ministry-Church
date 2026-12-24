import { redirect } from "next/navigation";
import { PortalNav, type PortalRole } from "@/components/portal-nav";
import { mustChangePassword } from "@/lib/password-change";
import { createServerSupabase, supabaseConfigured } from "@/lib/supabase";

export default async function PortalAuthedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!supabaseConfigured()) {
    return (
      <div className="container-site flex min-h-[50vh] items-center justify-center py-16">
        <div className="card max-w-md p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-navy-950">Member Portal</h1>
          <p className="mt-3 text-sm leading-relaxed text-navy-700/85">
            The member portal isn&apos;t configured yet. Add Supabase credentials to
            `.env.local` and run `supabase/schema.sql` to enable it.
          </p>
        </div>
      </div>
    );
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/portal/login");
  if (mustChangePassword(user)) {
    redirect("/portal/change-password");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role, is_admin")
    .eq("id", user.id)
    .single();

  const portalRole: PortalRole =
    profile?.role === "super_admin" || profile?.role === "admin" || profile?.role === "editor"
      ? profile.role
      : profile?.is_admin
        ? "admin"
        : "member";

  return (
    <div className="bg-navy-50/60 lg:flex">
      <PortalNav name={profile?.full_name || user.email || "Member"} role={portalRole} />
      {children}
    </div>
  );
}
