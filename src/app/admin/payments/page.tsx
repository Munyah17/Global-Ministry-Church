import Link from "next/link";
import {
  deletePaymentMethod,
  upsertGivingSettings,
  upsertPaymentMethod,
} from "@/app/admin/manage-actions";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { SupabaseNotice } from "@/components/admin/supabase-notice";
import { adminRole } from "@/lib/auth";
import { GIVING_SETTING_KEYS } from "@/lib/giving-settings";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

import { ConfirmActionButton } from "@/components/admin/confirm-action-button";
const inputCls =
  "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; kind?: string }>;
}) {
  const { edit, kind } = await searchParams;
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="payments.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display text-3xl font-bold text-navy-950">Payment methods</h1>
        <p className="mt-1 text-sm text-navy-700/75">
          Ways to give shown on the Donate page — bank accounts, mobile money, other channels.
        </p>
        {serviceConfigured() ? (
          <>
            <Manager edit={Number(edit) || null} kind={kind ?? "all"} />
            <GivingSettings />
          </>
        ) : (
          <SupabaseNotice />
        )}
      </div>
    </AdminGuard>
  );
}

async function GivingSettings() {
  const sb = createServiceSupabase();
  const { data } = await sb
    .from("site_settings")
    .select("key,value")
    .in("key", [...GIVING_SETTING_KEYS]);
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));

  return (
    <form action={upsertGivingSettings} id="giving" className="card mt-6 space-y-5 p-6 scroll-mt-28">
      <div>
        <h2 className="font-display text-xl font-bold text-navy-950">
          Bank account &amp; proof of payment
        </h2>
        <p className="mt-1 text-sm text-navy-700/75">
          Destination details on the Donate page — the bank account shown for direct transfers and
          where donors send proof of payment. Leave a field blank to use the built-in default.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <input name="bank_name" placeholder="Bank name" defaultValue={s.bank_name ?? ""} className={inputCls} />
        <input name="bank_account_name" placeholder="Account name" defaultValue={s.bank_account_name ?? ""} className={inputCls} />
        <input name="bank_account_number" placeholder="Account number" defaultValue={s.bank_account_number ?? ""} className={inputCls} />
        <input name="bank_branch" placeholder="Branch" defaultValue={s.bank_branch ?? ""} className={inputCls} />
        <input name="bank_swift" placeholder="SWIFT" defaultValue={s.bank_swift ?? ""} className={inputCls} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <input name="pop_whatsapp" placeholder="PoP WhatsApp link (https://wa.me/…)" defaultValue={s.pop_whatsapp ?? ""} className={inputCls} />
        <input name="pop_email" type="email" placeholder="PoP email address" defaultValue={s.pop_email ?? ""} className={inputCls} />
      </div>
      <textarea
        name="pop_note"
        rows={2}
        placeholder="Proof-of-payment instructions shown to donors"
        defaultValue={s.pop_note ?? ""}
        className={inputCls}
      />
      <button type="submit" className="btn-primary">Save giving details</button>
    </form>
  );
}

async function Manager({ edit, kind }: { edit: number | null; kind: string }) {
  const sb = createServiceSupabase();
  const [{ data: rows }, { data: editing }] = await Promise.all([
    sb.from("payment_methods").select("*").order("sort_order").order("label"),
    edit ? sb.from("payment_methods").select("*").eq("id", edit).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const shown = (rows ?? []).filter((m) => (kind === "all" ? true : m.kind === kind));

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <form action={upsertPaymentMethod} id="new" className="card h-fit space-y-4 p-6 scroll-mt-28">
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
        <FilterPills
          base="/admin/payments"
          param="kind"
          current={kind}
          options={[["all", "All"], ["bank", "Bank"], ["card", "Card / online"], ["mobile", "Mobile money"], ["other", "Other"]]}
        />
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-navy-700/80">
            No payment methods yet — the Donate page falls back to the built-in bank details.
          </div>
        )}
        {shown.map((m) => (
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
          </div>
        ))}
      </div>
    </div>
  );
}
