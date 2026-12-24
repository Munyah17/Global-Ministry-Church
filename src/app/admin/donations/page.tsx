import Link from "next/link";
import { deleteDonation, recordDonation } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { formatDate } from "@/components/post-card";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminDonationsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; status?: string }>;
}) {
  const { edit, status } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="donations.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Donations</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          All gifts — online checkouts, bank transfers and manual records.
        </p>
        {serviceConfigured() ? (
          <Manager edit={Number(edit) || null} status={status ?? "all"} />
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit, status }: { edit: number | null; status: string }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("donations").select("*").order("received_at", { ascending: false }).limit(100),
    edit ? sb.from("donations").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  const received = (rows ?? []).filter((d) => d.status === "received");
  const total = received.reduce((s, d) => s + Number(d.amount), 0);
  const shown = (rows ?? []).filter((d) => status === "all" || d.status === status);
  const pills = [
    ["all", "All"],
    ["pending", "Pending"],
    ["received", "Received"],
    ["refunded", "Refunded"],
  ];

  return (
    <>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="eyebrow">Received</p>
          <p className="font-display mt-1 text-2xl font-bold text-navy-950">${total.toFixed(2)}</p>
        </div>
        <div className="card p-5">
          <p className="eyebrow">Records</p>
          <p className="font-display mt-1 text-2xl font-bold text-navy-950">{(rows ?? []).length}</p>
        </div>
        <div className="card p-5">
          <p className="eyebrow">Pending</p>
          <p className="font-display mt-1 text-2xl font-bold text-navy-950">
            {(rows ?? []).filter((d) => d.status === "pending").length}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <form action={recordDonation} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
          <h2 className="font-display text-xl font-bold text-navy-950">
            {editing ? "Edit donation" : "Record donation"}
          </h2>
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <div className="grid grid-cols-2 gap-3">
            <input name="donor_name" placeholder="Donor name" defaultValue={editing?.donor_name ?? ""} className={inputCls} />
            <input name="donor_email" type="email" placeholder="Donor email" defaultValue={editing?.donor_email ?? ""} className={inputCls} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input name="amount" type="number" min={0.01} step="0.01" required placeholder="Amount" defaultValue={editing?.amount ?? ""} className={inputCls} />
            <input name="currency" placeholder="USD" defaultValue={editing?.currency ?? "USD"} className={inputCls} />
            <input name="received_at" type="date" defaultValue={editing?.received_at ?? ""} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select name="method" defaultValue={editing?.method ?? "other"} className={inputCls}>
              <option value="stripe">Card / Stripe</option>
              <option value="paynow">Paynow</option>
              <option value="bank">Bank transfer</option>
              <option value="cash">Cash</option>
              <option value="other">Other</option>
            </select>
            <select name="status" defaultValue={editing?.status ?? "received"} className={inputCls}>
              <option value="received">Received</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
          <input name="reference" placeholder="Reference (checkout/session ID)" defaultValue={editing?.reference ?? ""} className={inputCls} />
          <input name="note" placeholder="Note (e.g. Tithe, Building fund)" defaultValue={editing?.note ?? ""} className={inputCls} />
          <div className="flex gap-3">
            <button type="submit" className="btn-primary flex-1">{editing ? "Save changes" : "Record"}</button>
            {editing && <Link href="/admin/donations" className="btn-outline">Cancel</Link>}
          </div>
        </form>

        <div className="card overflow-x-auto">
          <div className="flex gap-2 border-b border-navy-100 px-5 py-3">
            {pills.map(([key, label]) => (
              <Link
                key={key}
                href={`/admin/donations?status=${key}`}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  status === key ? "bg-navy-950 text-white" : "bg-navy-100 text-navy-700 hover:bg-navy-200"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-navy-100 bg-navy-50/60 text-xs uppercase tracking-wider text-navy-700">
                <th className="px-5 py-3.5 font-semibold">Donor</th>
                <th className="px-5 py-3.5 font-semibold">Date</th>
                <th className="px-5 py-3.5 font-semibold">Method</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 text-right font-semibold">Amount</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {shown.map((d) => (
                <tr key={d.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-navy-950">{d.donor_name || "Anonymous"}</p>
                    {d.reference && <p className="text-xs text-navy-700/60">{d.reference}</p>}
                  </td>
                  <td className="px-5 py-3">{formatDate(d.received_at)}</td>
                  <td className="px-5 py-3 capitalize">{d.method}</td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      d.status === "received" ? "bg-green-100 text-green-700"
                      : d.status === "pending" ? "bg-gold-100 text-gold-700"
                      : "bg-navy-100 text-navy-600"
                    }`}>{d.status}</span>
                  </td>
                  <td className="px-5 py-3 text-right font-semibold">
                    {d.currency} {Number(d.amount).toFixed(2)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <Link href={`/admin/donations?edit=${d.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                        Edit
                      </Link>
                      <form action={deleteDonation} className="inline">
                        <input type="hidden" name="id" value={d.id} />
                        <ConfirmActionButton
                      title="Delete record?"
                      message="Delete this record? This cannot be undone."
                      confirmLabel="Delete"
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Delete
                    </ConfirmActionButton>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-navy-700/70">
                    {status === "all" ? "No donations recorded yet." : `No ${status} donations.`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
