import { requirePortalUser } from "@/lib/portal-user";
import Link from "next/link";
import { formatDate } from "@/components/post-card";

export default async function PortalDashboard() {
  const { supabase, user } = await requirePortalUser();

  const [{ data: profile }, { data: announcements }, { data: pledges }] = await Promise.all([
    supabase.from("profiles").select("role, is_admin").eq("id", user.id).maybeSingle(),
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(10),
    supabase
      .from("pledges")
      .select("id, amount, status")
      .eq("member_id", user.id)
      .eq("status", "open"),
  ]);

  const openPledges = (pledges ?? []).reduce((s, p) => s + Number(p.amount), 0);
  const staffRole =
    profile?.role === "super_admin" || profile?.role === "admin" || profile?.role === "editor"
      ? profile.role
      : profile?.is_admin
        ? "admin"
        : null;

  return (
    <div className="container-site py-10">
      <h1 className="font-display text-3xl font-bold text-navy-950">Dashboard</h1>
      <p className="mt-1 text-sm text-navy-700/75">Welcome to your member portal.</p>

      {staffRole && (
        <Link href="/portal/admin-access" className="card mt-8 block border border-gold-300 bg-gold-100/70 p-6 transition-shadow hover:shadow-md">
          <p className="eyebrow">Staff access</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-xl font-bold text-navy-950">Open the full admin dashboard</p>
              <p className="mt-1 text-sm text-navy-700/80">
                Your {staffRole.replace("_", " ")} access includes the complete administration area for your role.
              </p>
            </div>
            <span className="btn-primary px-5 py-2.5 text-xs">Open administration</span>
          </div>
        </Link>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link href="/portal/sermons" className="card p-6 transition-shadow hover:shadow-md">
          <p className="eyebrow">Latest</p>
          <p className="mt-2 font-semibold text-navy-950">Sermons &amp; teachings</p>
          <p className="mt-1 text-sm text-navy-700/80">Catch up on recent messages.</p>
        </Link>
        <Link href="/portal/giving" className="card p-6 transition-shadow hover:shadow-md">
          <p className="eyebrow">Stewardship</p>
          <p className="mt-2 font-semibold text-navy-950">Giving &amp; pledges</p>
          <p className="mt-1 text-sm text-navy-700/80">
            {openPledges > 0 ? `Open pledges: $${openPledges.toFixed(2)}` : "View your giving history."}
          </p>
        </Link>
        <Link href="/portal/profile" className="card p-6 transition-shadow hover:shadow-md">
          <p className="eyebrow">You</p>
          <p className="mt-2 font-semibold text-navy-950">Profile &amp; ministries</p>
          <p className="mt-1 text-sm text-navy-700/80">Update details, join a ministry.</p>
        </Link>
      </div>

      <h2 className="font-display mt-10 text-2xl font-bold text-navy-950">Announcements</h2>
      {(announcements ?? []).length === 0 ? (
        <div className="card mt-4 p-8 text-center text-sm text-navy-700/80">
          No announcements yet — check back soon.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {(announcements ?? []).map((a) => (
            <div key={a.id} className="card p-6">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-semibold text-navy-950">{a.title}</h3>
                <span className="shrink-0 text-xs text-navy-700/60">{formatDate(a.created_at)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">{a.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
