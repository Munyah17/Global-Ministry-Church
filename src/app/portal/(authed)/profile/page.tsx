import { requirePortalUser } from "@/lib/portal-user";
import Link from "next/link";
import { joinMinistry, leaveMinistry, updateProfile } from "@/app/portal/actions";
import { CheckIcon, MinistryIcon } from "@/components/icons";
import { site } from "@/lib/site";

export default async function ProfilePage() {
  const { supabase, user } = await requirePortalUser();

  const [{ data: profile }, { data: signups }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("ministry_signups").select("ministry").eq("member_id", user.id),
  ]);

  const joined = new Set((signups ?? []).map((s) => s.ministry));
  const inputCls =
    "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

  return (
    <div className="container-site py-10">
      <h1 className="font-display text-3xl font-bold text-navy-950">Profile &amp; Ministries</h1>
      <p className="mt-1 text-sm text-navy-700/75">Your details and ministry involvement.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <form action={updateProfile} className="card h-fit space-y-4 p-6">
          <h2 className="font-display text-xl font-bold text-navy-950">My details</h2>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
              Full name
            </label>
            <input name="full_name" defaultValue={profile?.full_name ?? ""} required className={inputCls} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
              Email
            </label>
            <input value={profile?.email ?? user?.email ?? ""} disabled className={`${inputCls} opacity-60`} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
              Phone
            </label>
            <input name="phone" type="tel" defaultValue={profile?.phone ?? ""} className={inputCls} />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="btn-primary">Save changes</button>
            <Link href="/portal/change-password" className="text-sm font-semibold text-navy-600 hover:text-gold-700">
              Change password
            </Link>
          </div>
        </form>

        <div className="card h-fit p-6">
          <h2 className="font-display text-xl font-bold text-navy-950">Ministry sign-ups</h2>
          <p className="mt-1 text-xs text-navy-700/75">
            Tap a ministry to join or leave — the team leader will be in touch.
          </p>
          <div className="mt-4 grid gap-2.5">
            {site.ministries.map((m) => {
              const isMember = joined.has(m.name);
              return (
                <form
                  key={m.name}
                  action={isMember ? leaveMinistry : joinMinistry}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                    isMember ? "border-gold-500 bg-gold-100/50" : "border-navy-200 hover:border-gold-400"
                  }`}
                >
                  <input type="hidden" name="ministry" value={m.name} />
                  <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isMember ? "bg-gold-500 text-navy-950" : "bg-navy-950 text-gold-400"}`}>
                    <MinistryIcon name={m.icon} className="h-5 w-5" />
                  </span>
                  <span className="flex-1 text-sm font-semibold text-navy-950">{m.name}</span>
                  <button
                    type="submit"
                    className={`text-xs font-bold ${isMember ? "text-navy-600 hover:text-red-600" : "text-gold-700 hover:text-gold-600"}`}
                  >
                    {isMember ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckIcon className="h-4 w-4" /> Joined · Leave
                      </span>
                    ) : (
                      "Join"
                    )}
                  </button>
                </form>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
