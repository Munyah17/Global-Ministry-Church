import type { Metadata } from "next";
import { DonateForm } from "@/components/donate-form";
import { DonateMethodCards } from "@/components/donate-method-cards";
import { HeartIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Give / Donate",
  description: `Partner with ${site.name} — give tithes, offerings and donations securely online.`,
};

export default function DonatePage() {
  const bank = site.bankTransfer;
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
              care and missions. Give securely online by card or Paynow, or make a direct bank
              transfer.
            </p>
          </div>

          <DonateMethodCards />

          <div id="bank-details" className="card scroll-mt-24 p-7">
            <h3 className="font-display text-lg font-bold text-navy-950">
              Bank transfer details
            </h3>
            <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
              <Row label="Bank" value={bank.bank} />
              <Row label="Account name" value={bank.accountName} />
              <Row label="Account number" value={bank.accountNumber} />
              <Row label="Branch" value={bank.branch} />
              <Row label="SWIFT" value={bank.swift} />
            </dl>
            <p className="mt-4 text-xs text-navy-700/70">
              Please use your name and “Offering” or “Tithe” as the transfer reference.
            </p>
          </div>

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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-navy-100 pb-2 sm:block sm:border-0 sm:pb-0">
      <dt className="text-navy-700/75">{label}</dt>
      <dd className="font-semibold text-navy-950">{value}</dd>
    </div>
  );
}
