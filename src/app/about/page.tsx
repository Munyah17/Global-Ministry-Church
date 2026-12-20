import type { Metadata } from "next";
import Link from "next/link";
import { CheckIcon, ClockIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Us",
  description: `Learn about ${site.name} — our story, mission, vision and values.`,
};

const values = [
  {
    title: "The Word First",
    body: "Scripture is our foundation — preached faithfully and lived out daily.",
  },
  {
    title: "Authentic Worship",
    body: "We worship in spirit and in truth, creating space for God's presence.",
  },
  {
    title: "Family & Community",
    body: "Nobody walks alone. We are a family that carries one another's burdens.",
  },
  {
    title: "Servant Leadership",
    body: "We lead by serving — following the example of Christ in all we do.",
  },
  {
    title: "Excellence",
    body: "We offer God our very best in ministry, stewardship and character.",
  },
  {
    title: "Mission & Outreach",
    body: "The Gospel is for everyone — we go, give and send until all have heard.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About us"
        title="A church on a mission of love."
        intro={`${site.name} exists to raise a people who know God intimately, love one another deeply, and serve the world faithfully.`}
      />

      <section className="container-site grid gap-12 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Our story</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
            From a small fellowship to a global family.
          </h2>
          <div className="mt-5 space-y-4 leading-relaxed text-navy-800/90">
            <p>
              {site.name} began as a small prayer fellowship — a handful of believers gathering in
              a living room with a shared conviction that God wanted to do something new in our
              city. Week by week, God added to the family.
            </p>
            <p>
              Today we are a growing, multicultural congregation with ministries serving children,
              youth, families and communities. Our doors — and our hearts — remain open to all who
              seek God.
            </p>
          </div>
        </div>
        <div className="space-y-5">
          <div className="card p-7">
            <h3 className="font-display text-xl font-bold text-navy-950">Our mission</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">
              To know Christ and make Him known — raising disciples who transform their families,
              communities and nations.
            </p>
          </div>
          <div className="card p-7">
            <h3 className="font-display text-xl font-bold text-navy-950">Our vision</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/90">
              A global family of Spirit-filled believers, established in the Word and impacting
              every sphere of society with the love of Jesus.
            </p>
          </div>
          <div className="card bg-navy-950 p-7 text-white ring-0">
            <h3 className="font-display text-xl font-bold text-gold-400">Join us this week</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              {site.serviceTimes.map((s) => (
                <li key={s.name} className="flex items-start gap-2.5">
                  <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <span>
                    <span className="font-medium">{s.name}</span>
                    <span className="block text-white/60">{s.time}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-24">
          <p className="eyebrow">What we hold dear</p>
          <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">Our values</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {values.map((v) => (
              <div key={v.title} className="card p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gold-100 text-gold-700">
                  <CheckIcon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-3 font-semibold text-navy-950">{v.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-navy-700/85">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-site py-16 sm:py-20">
        <div className="card flex flex-col items-start gap-5 bg-navy-950 p-8 text-white ring-0 sm:flex-row sm:items-center sm:justify-between sm:p-12">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Come and see for yourself.
            </h2>
            <p className="mt-2 text-white/75">
              We&apos;d love to welcome you this Sunday — come as you are.
            </p>
          </div>
          <Link href="/contact" className="btn-primary shrink-0">
            Plan a Visit
          </Link>
        </div>
      </section>
    </>
  );
}
