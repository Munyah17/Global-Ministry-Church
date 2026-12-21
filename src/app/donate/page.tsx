import type { Metadata } from "next";
import { DirectTransfer, type DirectMethod } from "@/components/direct-transfer";
import { DonateForm } from "@/components/donate-form";
import { DonateMethodCards } from "@/components/donate-method-cards";
import { HeartIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { getPaymentMethods } from "@/lib/content";
import { GIVING_SETTING_KEYS } from "@/lib/giving-settings";
import { site } from "@/lib/site";
import { createServiceSupabase, serviceConfigured } from "@/lib/supabase";

// Bank + proof-of-payment details are admin-editable via /admin/payments
// (site_settings rows); site.ts values are the built-in fallback.
async function getGivingDetails() {
  const bank = { ...site.bankTransfer };
  const pop = { ...site.proofOfPayment };
  if (!serviceConfigured()) return { bank, pop };
  const { data } = await createServiceSupabase()
    .from("site_settings")
    .select("key,value")
    .in("key", [...GIVING_SETTING_KEYS]);
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  const pick = (k: string, fallback: string) => (s[k] ? s[k] : fallback);
  return {
    bank: {
      bank: pick("bank_name", bank.bank),
      accountName: pick("bank_account_name", bank.accountName),
      accountNumber: pick("bank_account_number", bank.accountNumber),
      branch: pick("bank_branch", bank.branch),
      swift: pick("bank_swift", bank.swift),
    },
    pop: {
      whatsapp: pick("pop_whatsapp", pop.whatsapp),
      email: pick("pop_email", pop.email),
      note: pick("pop_note", pop.note),
    },
  };
}

export const metadata: Metadata = {
  title: "Give / Donate",
  description: `Partner with ${site.name} — give tithes, offerings and donations securely online or by direct transfer.`,
};

export default async function DonatePage() {
  const [dbMethods, { bank, pop }] = await Promise.all([
    getPaymentMethods(),
    getGivingDetails(),
  ]);

  // Built-in direct-transfer options, enriched/overridden by admin-managed
  // payment_methods rows (kind mobile/bank/other → shown as extra options).
  const direct: DirectMethod[] = site.directTransfers.map((d) => {
    const db = dbMethods.find(
      (m) =>
        (d.id === "bank" && m.kind === "bank") ||
        m.label.toLowerCase().includes(d.id)
    );
    return { id: d.id, label: d.label, steps: d.steps, details: db?.details || undefined };
  });
  for (const m of dbMethods) {
    if (direct.some((d) => d.label === m.label)) continue;
    direct.push({
      id: `db-${m.id}`,
      label: m.label,
      steps: ["Follow the instructions below.", "Keep your receipt or confirmation."],
      details: m.details,
    });
  }

  return (
    <>
      <PageHeader
        eyebrow="Give"
        title="Generosity changes lives."
        intro='"Each of you should give what you have decided in your heart to give, for God loves a cheerful giver." — 2 Corinthians 9:7'
      />

      <section className="container-site grid gap-10 py-16 sm:py-20 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          <div>
            <h2 className="font-display text-2xl font-bold text-navy-950">Ways to give</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-navy-700/85">
              Your tithes, offerings and donations support our services, outreaches, community
              care and missions. Give online by card, EcoCash, InnBucks, Omari or OneMoney —
              or send a direct transfer and share your proof of payment.
            </p>
          </div>

          <DonateMethodCards />

          <DirectTransfer methods={direct} pop={pop} bank={bank} />

          <div className="card flex items-start gap-4 bg-navy-950 p-7 text-white ring-0">
            <HeartIcon className="mt-1 h-6 w-6 shrink-0 text-gold-400" />
            <p className="text-sm leading-relaxed text-white/80">
              Every gift is received with gratitude and stewarded with integrity and
              accountability. If you have questions about giving, please{" "}
              <a href="/contact" className="text-gold-400 underline underline-offset-4">
                contact us
              </a>
              .
            </p>
          </div>
        </div>

        <aside id="give-online" className="scroll-mt-24">
          <DonateForm
            enabled={{
              stripe: !!process.env.STRIPE_SECRET_KEY,
              paynow: !!(process.env.PAYNOW_INTEGRATION_ID && process.env.PAYNOW_INTEGRATION_KEY),
            }}
          />
        </aside>
      </section>
    </>
  );
}
