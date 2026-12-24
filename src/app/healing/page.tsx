import type { Metadata } from "next";
import Link from "next/link";
import { BibleIcon, CheckIcon, MinistryIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { PrayerRequestForm } from "@/components/prayer-request-form";
import { getPrayerPoints } from "@/lib/content";
import { getDepartments } from "@/lib/departments";

export const metadata: Metadata = {
  title: "Healing & Prayer",
  description:
    "Healing & Deliverance at Talitha Cumi — send a prayer request and join the intercession prayer points.",
};

const FALLBACK_POINTS = [
  "Healing and deliverance for the sick and afflicted in our families.",
  "Restoration of marriages, homes and broken relationships.",
  "Freedom from oppression, fear and every yoke of bondage.",
  "Covering over our children, the youth and the work of our hands.",
];

export default async function HealingPage() {
  const [points, departments] = await Promise.all([getPrayerPoints(), getDepartments()]);
  const healing = departments.find((d) => d.name === "Healing & Deliverance");

  return (
    <>
      <PageHeader
        eyebrow="Healing & Deliverance"
        title="The prayer of faith will save the sick."
        intro="“The Lord will raise them up.” — James 5:15. Our Healing & Deliverance department stands with you in prayer."
      />

      <section className="container-site grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_420px]">
        <div className="space-y-8">
          <div className="card p-8">
            <div className="flex items-center gap-4">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-950 text-gold-400">
                <MinistryIcon name="prayer" className="h-6 w-6" />
              </span>
              <div>
                <h2 className="font-display text-xl font-bold text-navy-950">
                  Healing &amp; Deliverance Department
                </h2>
                {healing && (
                  <p className="text-sm text-navy-700/80">
                    Led by {healing.head}
                    {healing.deputy ? ` · assisted by ${healing.deputy}` : ""}
                  </p>
                )}
              </div>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-navy-700/90">
              Whatever you are facing — sickness, oppression, family battles or seasons you
              cannot name — you do not have to stand alone. Send your request and our
              intercessors will carry it before the Lord.
            </p>
          </div>

          <div className="card p-8">
            <h2 className="font-display text-xl font-bold text-navy-950">
              Intercession prayer points
            </h2>
            <p className="mt-1 text-sm text-navy-700/75">
              Pray these with us — points are kept current by the intercession team.
            </p>
            {points.length === 0 ? (
              <ul className="mt-5 space-y-3">
                {FALLBACK_POINTS.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-sm text-navy-800">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-100">
                      <CheckIcon className="h-3 w-3 text-gold-700" />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5 space-y-5">
                {points.map((pp) => (
                  <div key={pp.id} className="rounded-xl bg-navy-50 p-5">
                    <p className="font-semibold text-navy-950">{pp.title}</p>
                    {pp.points && (
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">
                        {pp.points}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card flex items-start gap-4 bg-navy-950 p-7 text-white ring-0">
            <BibleIcon className="mt-1 h-6 w-6 shrink-0 text-gold-400" />
            <div>
              <p className="font-display font-bold">Also read the daily devotion</p>
              <p className="mt-1 text-sm text-white/75">
                Scripture, reflection and prayer points are shared every day.
              </p>
              <Link
                href="/devotions"
                className="mt-3 inline-block text-sm font-semibold text-gold-400 underline underline-offset-4 hover:text-gold-300"
              >
                Read today&apos;s devotion
              </Link>
            </div>
          </div>
        </div>

        <aside>
          <h2 className="font-display text-2xl font-bold text-navy-950">Send a prayer request</h2>
          <p className="mt-1 mb-5 text-sm text-navy-700/75">
            Requests go straight to the Healing &amp; Deliverance team.
          </p>
          <PrayerRequestForm />
        </aside>
      </section>
    </>
  );
}
