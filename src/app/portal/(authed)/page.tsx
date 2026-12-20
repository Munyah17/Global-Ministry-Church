import Link from "next/link";
import { formatDate } from "@/components/post-card";
import { createServerSupabase } from "@/lib/supabase";

export default async function PortalDashboard() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: announcements }, { data: pledges }] = await Promise.all([
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(10),
    supabase
      .from("pledges")
      .select("id, amount, status")
      .eq("member_id", user!.id)
      .eq("status", "open"),
  ]);

  const openPledges = (pledges ?? []).reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div className="container-site py-10">
      <h1 className="font-display text-3xl font-bold text-navy-950">Dashboard</h1>
      <p className="mt-1 text-sm text-navy-700/75">Welcome to your member portal.</p>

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
