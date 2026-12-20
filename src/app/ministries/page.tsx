import type { Metadata } from "next";
import Link from "next/link";
import { MinistryIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Our Ministries",
  description: `Explore the ministries of ${site.name} — find a place to grow and serve.`,
};

export default function MinistriesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Our ministries"
        title="Everyone has a place to grow and serve."
        intro="From children to adults, worship to outreach — our ministries exist to help you grow in faith and use your gifts for God's glory."
      />

      <section className="container-site py-16 sm:py-24">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {site.ministries.map((m) => (
            <div key={m.name} className="card group p-7 transition-shadow hover:shadow-md">
              <span className="inline-flex h-13 w-13 items-center justify-center rounded-2xl bg-navy-950 text-gold-400 transition-colors group-hover:bg-gold-500 group-hover:text-navy-950">
                <MinistryIcon name={m.icon} className="h-7 w-7" />
              </span>
              <h2 className="font-display mt-5 text-xl font-bold text-navy-950">{m.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-navy-700/85">{m.description}</p>
            </div>
          ))}
        </div>

        <div className="card mt-12 flex flex-col items-start gap-5 bg-navy-950 p-8 text-white ring-0 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Ready to get involved?
            </h2>
            <p className="mt-2 text-white/75">
              Tell us where you&apos;d like to serve — we&apos;ll help you find your fit.
            </p>
          </div>
          <Link href="/contact" className="btn-primary shrink-0">
            Contact Us
          </Link>
        </div>
      </section>
    </>
  );
}
