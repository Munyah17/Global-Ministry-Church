import { deleteGiving, recordGiving } from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
export default async function AdminGivingPage({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; method?: string }>;
}) {
  const { f, method } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="giving.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Giving records</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Record member giving — members see these in their portal.
        </p>
        {serviceConfigured() ? (
          <GivingManager monthOnly={f === "month"} method={method ?? "all"} />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function GivingManager({ monthOnly, method }: { monthOnly: boolean; method: string }) {
  const sb = createServiceSupabase();
  const [{ data: members }, { data: records }] = await Promise.all([
    sb.from("profiles").select("id, full_name, email").order("full_name"),
    sb.from("giving").select("*").order("given_at", { ascending: false }).limit(200),
  ]);
  const monthStart = new Date().toISOString().slice(0, 7);
  const shown = (records ?? []).filter(
    (g) =>
      (!monthOnly || String(g.given_at).startsWith(monthStart)) &&
      (method === "all" || g.method === method)
  );

  const nameOf = new Map((members ?? []).map((m) => [m.id, m.full_name || m.email]));
  const inputCls =
    "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
      <form action={recordGiving} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
        <h2 className="font-display text-xl font-bold text-navy-950">Record a gift</h2>
        <select name="member_id" required className={inputCls} defaultValue="">
          <option value="" disabled>Select member…</option>
          {(members ?? []).map((m) => (
            <option key={m.id} value={m.id}>
              {m.full_name || m.email}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-3">
          <input name="amount" type="number" min={0.01} step="0.01" required placeholder="Amount" className={inputCls} />
          <input name="given_at" type="date" className={inputCls} />
        </div>
        <select name="method" className={inputCls} defaultValue="cash">
          <option value="cash">Cash</option>
          <option value="stripe">Card / Stripe</option>
          <option value="paynow">Paynow</option>
          <option value="bank">Bank transfer</option>
        </select>
        <input name="note" placeholder="Note (e.g. Tithe, Offering, Building fund)" className={inputCls} />
        <button type="submit" className="btn-primary w-full">Record</button>
      </form>

      <div className="space-y-4">
        <FilterPills
          base="/admin/giving"
          param="method"
          current={method}
          options={[["all", "All"], ["cash", "Cash"], ["bank", "Bank"], ["paynow", "Paynow"], ["stripe", "Stripe"]]}
        />
        <div className="card overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead>
            <tr className="border-b border-navy-100 bg-navy-50/60 text-xs uppercase tracking-wider text-navy-700">
              <th className="px-5 py-3.5 font-semibold">Member</th>
              <th className="px-5 py-3.5 font-semibold">Date</th>
              <th className="px-5 py-3.5 font-semibold">Method</th>
              <th className="px-5 py-3.5 font-semibold">Note</th>
              <th className="px-5 py-3.5 text-right font-semibold">Amount</th>
              <th className="px-5 py-3.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {shown.map((g) => (
              <tr key={g.id}>
                <td className="px-5 py-3 font-medium text-navy-950">{nameOf.get(g.member_id) ?? "—"}</td>
                <td className="px-5 py-3">{formatDate(g.given_at)}</td>
                <td className="px-5 py-3 capitalize">{g.method}</td>
                <td className="px-5 py-3 text-navy-700/80">{g.note || "—"}</td>
                <td className="px-5 py-3 text-right font-semibold">${Number(g.amount).toFixed(2)}</td>
                <td className="px-5 py-3 text-right">
                  <form action={deleteGiving} className="inline">
                    <input type="hidden" name="id" value={g.id} />
                    <ConfirmActionButton
                      title="Delete record?"
                      message="Delete this record? This cannot be undone."
                      confirmLabel="Delete"
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </ConfirmActionButton>
                  </form>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-navy-700/70">
                  No giving recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
