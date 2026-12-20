import { toggleMemberAdmin } from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export default async function MembersPage() {
  return (
    <AdminGuard>
      <AdminNav />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Members</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Registered member accounts from the portal.
        </p>
        {serviceConfigured() ? <MembersTable /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function MembersTable() {
  const sb = createServiceSupabase();
  const [{ data: members }, { data: signups }] = await Promise.all([
    sb.from("profiles").select("*").order("created_at", { ascending: false }),
    sb.from("ministry_signups").select("member_id, ministry"),
  ]);

  const ministriesByMember = new Map<string, string[]>();
  for (const s of signups ?? []) {
    ministriesByMember.set(s.member_id, [...(ministriesByMember.get(s.member_id) ?? []), s.ministry]);
  }

  if (!members || members.length === 0) {
    return (
      <div className="card mt-8 p-10 text-center text-sm text-navy-700/80">
        No members registered yet — they&apos;ll appear here once people sign up in the portal.
      </div>
    );
  }

  return (
    <div className="card mt-8 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-navy-100 bg-navy-50/60 text-xs uppercase tracking-wider text-navy-700">
            <th className="px-5 py-3.5 font-semibold">Member</th>
            <th className="px-5 py-3.5 font-semibold">Contact</th>
            <th className="px-5 py-3.5 font-semibold">Ministries</th>
            <th className="px-5 py-3.5 font-semibold">Role</th>
            <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-100">
          {members.map((m) => (
            <tr key={m.id}>
              <td className="px-5 py-4 font-semibold text-navy-950">{m.full_name || "—"}</td>
              <td className="px-5 py-4">
                <p>{m.email}</p>
                {m.phone && <p className="text-xs text-navy-700/75">{m.phone}</p>}
              </td>
              <td className="px-5 py-4">
                <div className="flex max-w-56 flex-wrap gap-1">
                  {(ministriesByMember.get(m.id) ?? []).map((min) => (
                    <span key={min} className="rounded-full bg-gold-100 px-2 py-0.5 text-xs text-gold-700">
                      {min}
                    </span>
                  ))}
                </div>
              </td>
              <td className="px-5 py-4">
                {m.is_admin ? (
                  <span className="text-xs font-semibold text-gold-700">Admin</span>
                ) : (
                  <span className="text-xs text-navy-600">Member</span>
                )}
              </td>
              <td className="px-5 py-4 text-right">
                <form action={toggleMemberAdmin} className="inline">
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="make_admin" value={String(!m.is_admin)} />
                  <button type="submit" className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                    {m.is_admin ? "Remove admin" : "Make admin"}
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
