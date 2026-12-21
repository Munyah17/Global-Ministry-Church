import Link from "next/link";
import { deletePaymentMethod, upsertPaymentMethod } from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard min="admin">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Payment methods</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Ways to give shown on the Donate page — bank accounts, mobile money, other channels.
        </p>
        {serviceConfigured() ? <Manager edit={Number(edit) || null} /> : <SupabaseNotice />}
      </div>
    </AdminGuard>
  );
}

async function Manager({ edit }: { edit: number | null }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("payment_methods").select("*").order("sort_order").order("label"),
    edit ? sb.from("payment_methods").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertPaymentMethod} className="card h-fit space-y-4 p-6">
        <h2 className="font-display text-xl font-bold text-navy-950">
          {editing ? "Edit method" : "New method"}
        </h2>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <input name="label" required placeholder="Label (e.g. Steward Bank USD)" defaultValue={editing?.label ?? ""} className={inputCls} />
        <select name="kind" defaultValue={editing?.kind ?? "bank"} className={inputCls}>
          <option value="bank">Bank transfer</option>
          <option value="card">Card / online</option>
          <option value="mobile">Mobile money</option>
          <option value="other">Other</option>
        </select>
        <textarea
          name="details"
          rows={5}
          placeholder={"Details shown to donors — e.g.\nBank: Steward Bank\nAccount name: …\nAccount number: …\nSWIFT: …"}
          defaultValue={editing?.details ?? ""}
          className={inputCls}
        />
        <input name="sort_order" type="number" placeholder="Sort order (0 first)" defaultValue={editing?.sort_order ?? 0} className={inputCls} />
        <label className="flex items-center gap-2 text-sm font-medium text-navy-800">
          <input type="checkbox" name="enabled" defaultChecked={editing ? editing.enabled : true} className="h-4 w-4 accent-gold-600" />
          Enabled (shown on /donate)
        </label>
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1">{editing ? "Save changes" : "Add method"}</button>
          {editing && <Link href="/admin/payments" className="btn-outline">Cancel</Link>}
        </div>
      </form>

      <div className="space-y-4">
        {(rows ?? []).length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No payment methods yet — the Donate page falls back to the built-in bank details.
          </div>
        )}
        {(rows ?? []).map((m) => (
          <div key={m.id} className="card flex items-start justify-between gap-4 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold capitalize text-gold-700">{m.kind}</span>
                <p className="font-semibold text-navy-950">{m.label}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.enabled ? "bg-green-100 text-green-700" : "bg-navy-100 text-navy-600"}`}>
                  {m.enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              {m.details && (
                <p className="mt-1 whitespace-pre-wrap text-sm text-navy-700/85">{m.details}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`/admin/payments?edit=${m.id}`} className="text-xs font-semibold text-navy-600 hover:text-gold-700">
                Edit
              </Link>
              <form action={deletePaymentMethod}>
                <input type="hidden" name="id" value={m.id} />
                <button type="submit" className="text-xs font-semibold text-red-600 hover:underline">
                  Delete
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
