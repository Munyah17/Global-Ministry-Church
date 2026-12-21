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
      </section>

      {/* The watches */}
      <section className="bg-navy-950 text-white">
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow !text-gold-400">The watches</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
              The hours are covered, in turn.
            </h2>
            <p className="mt-4 text-white/70">
              A watch is a set period of prayer kept at an appointed hour. Our intercessors take
              them in rotation, each one knowing which hours are theirs and who stands before and
              after them.
            </p>
            <p className="mt-4 text-sm text-white/60">
              Every intercessor is given prayer sequences as training material — among them the
              Psalm 91, Psalm 118 and Psalm 35 sequences, with Isaiah 54:17 and Numbers 23:23.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {[
              {
                title: "What you receive",
                body: "A watch devotional for your hour, the prayer sequence that goes with it, and a leader to report to.",
              },
              {
                title: "What is asked",
                body: "That you keep the hour you accepted, and that you say so honestly when you cannot, so that it can be covered.",
              },
              {
                title: "Where it is kept",
                body: "Wherever you are. The watch is kept at home, in your own room, at the hour agreed.",
              },
              {
                title: "Coming onto the rota",
                body: "Speak to one of the enquiry contacts. New intercessors begin alongside an established one before taking an hour of their own.",
              },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                <h3 className="font-display text-lg font-bold text-gold-400">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{c.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/contact" className="btn-primary">
              Join the watches
            </Link>
          </div>
        </div>
      </section>

      {/* Global School of Ministry */}
      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Talitha Cumi Global School of Ministry</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
              Certificate in Theology
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-navy-700/85">
              Ten modules covering the ground a believer needs underfoot before teaching or leading
              anyone else. Taught online, at your own pace, under mentorship.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {["100% online", "Self-paced", "Under mentorship", "Open to all believers", "September intake", "Enrolment open"].map((b) => (
                <span key={b} className="rounded-full bg-gold-100 px-3.5 py-1.5 text-xs font-semibold text-gold-700">
                  {b}
                </span>
              ))}
            </div>
          </div>
          <ol className="mx-auto mt-10 grid max-w-4xl gap-3 sm:grid-cols-2">
            {[
              "Understanding Elohim",
              "Understanding Yeshua Jesus",
              "Holy Spirit",
              "The Five Fold Ministries",
              "Priesthood and Kingdoms",
              "Seasons and Kingdoms",
              "The 16 Fundamental Glorious Truths",
              "The 9 Fundamental Cs",
              "Marketplace Ministry",
              "Women in Ministry",
            ].map((m, i) => (
              <li key={m} className="card flex items-center gap-4 px-5 py-4">
                <span className="font-display text-lg font-bold text-gold-600">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-semibold text-navy-900">{m}</span>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/school" className="btn-primary">
              Visit the School of Ministry
            </Link>
            <Link href="/school/apply" className="btn-outline">
              Apply for intake
            </Link>
          </div>
        </div>
      </section>

      <section className="container-site py-16 sm:py-24">
        <div className="card mt-0 flex flex-col items-start gap-5 bg-navy-950 p-8 text-white ring-0 sm:flex-row sm:items-center sm:justify-between sm:p-10">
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
