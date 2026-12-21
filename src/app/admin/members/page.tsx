import { setMemberRole } from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

export default async function MembersPage() {
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard min="admin">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Members</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Registered member accounts — assign portal roles (member, editor, admin).
        </p>
        {serviceConfigured() ? <MembersTable /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

const ROLE_BADGE: Record<string, string> = {
  admin: "text-gold-700",
  editor: "text-navy-700",
  member: "text-navy-600",
};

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
          {members.map((m) => {
            const role = m.role ?? (m.is_admin ? "admin" : "member");
            return (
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
                  <span className={`text-xs font-semibold capitalize ${ROLE_BADGE[role] ?? "text-navy-600"}`}>
                    {role}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <form action={setMemberRole} className="flex items-center justify-end gap-2">
                    <input type="hidden" name="id" value={m.id} />
                    <select
                      name="role"
                      defaultValue={role}
                      className="rounded-lg border border-navy-200 bg-white px-2 py-1 text-xs outline-none focus:border-gold-500"
                    >
                      <option value="member">member</option>
                      <option value="editor">editor</option>
                      <option value="admin">admin</option>
                    </select>
                    <button type="submit" className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                      Set
                    </button>
                  </form>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
