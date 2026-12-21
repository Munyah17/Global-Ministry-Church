import type { Metadata } from "next";
import Link from "next/link";
import { BibleIcon, CalendarIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/components/post-card";
import { getDevotions } from "@/lib/content";

export const metadata: Metadata = {
  title: "Daily Devotion",
  description:
    "The daily intercession devotion — read today's scripture, reflection and prayer points.",
};

export default async function DevotionsPage() {
  const devotions = await getDevotions();
  const [today, ...past] = devotions;

  return (
    <>
      <PageHeader
        eyebrow="Daily devotion"
        title="Bread for the day, every day."
        intro="Our intercessors share a daily devotion — scripture, a word for the day and the prayer points we stand on together."
      />

      <section className="container-site py-14 sm:py-20">
        {devotions.length === 0 ? (
          <div className="card mx-auto max-w-xl p-10 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
              <BibleIcon className="h-6 w-6" />
            </span>
            <p className="font-display mt-4 text-xl font-bold text-navy-950">
              Today&apos;s devotion is on its way
            </p>
            <p className="mt-2 text-sm text-navy-700/80">
              Daily devotions are published every day — check back shortly.
            </p>
          </div>
        ) : (
          <>
            {today && <DevotionCard d={today} featured />}
            {past.length > 0 && (
              <>
                <h2 className="font-display mt-14 text-2xl font-bold text-navy-950">
                  Previous devotions
                </h2>
                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  {past.map((d) => (
                    <DevotionCard key={d.id} d={d} />
                  ))}
                </div>
              </>
            )}
          </>
        )}

        <div className="card mt-12 flex flex-col items-start gap-5 bg-navy-950 p-8 text-white ring-0 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold">Need prayer?</h2>
            <p className="mt-1 text-sm text-white/75">
              Our Healing &amp; Deliverance team prays over every request received.
            </p>
          </div>
          <Link href="/healing" className="btn-primary shrink-0">
            Send a prayer request
          </Link>
        </div>
      </section>
    </>
  );
}

type DevotionT = {
  id: number;
  devotion_date: string;
  title: string;
  scripture: string;
  body: string;
  prayer_points: string;
};

function DevotionCard({ d, featured }: { d: DevotionT; featured?: boolean }) {
  return (
    <article className={`card ${featured ? "p-8 sm:p-10" : "p-6"}`}>
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-600">
        <CalendarIcon className="h-3.5 w-3.5" /> {formatDate(d.devotion_date)}
        {featured && <span className="ml-2 rounded-full bg-gold-100 px-2.5 py-0.5">Latest</span>}
      </p>
      <h2 className={`font-display mt-2 font-bold text-navy-950 ${featured ? "text-3xl" : "text-xl"}`}>
        {d.title}
      </h2>
      {d.scripture && (
        <blockquote className="mt-4 border-l-4 border-gold-500 bg-gold-100/50 py-3 pl-5 pr-4 italic text-navy-700">
          {d.scripture}
        </blockquote>
      )}
      {d.body && (
        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">{d.body}</p>
      )}
      {d.prayer_points && (
        <div className="mt-5 rounded-xl bg-navy-50 p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-600">Prayer points</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-navy-800">
            {d.prayer_points}
          </p>
        </div>
      )}
    </article>
  );
}
