import Link from "next/link";
import { Hero } from "@/components/hero";
import { ArrowRightIcon, BibleIcon, CalendarIcon, CheckIcon, ClockIcon, HeartIcon, MapPinIcon, MinistryIcon } from "@/components/icons";
import { PostCard, formatDate } from "@/components/post-card";
import { getProgrammes, getUpcomingEvents } from "@/lib/content";
import { getHeroSlides } from "@/lib/hero-slides";
import { getPosts } from "@/lib/posts";
import { site } from "@/lib/site";

export default async function Home() {
  const latestPosts = getPosts().slice(0, 3);
  const [events, programmes, heroSlides] = await Promise.all([
    getUpcomingEvents(3),
    getProgrammes(),
    getHeroSlides(),
  ]);
  const serviceTimes =
    programmes.length > 0
      ? programmes.map((p) => ({
          name: p.title,
          time: [p.day_label, p.time_label].filter(Boolean).join(" · "),
        }))
      : site.serviceTimes;

  return (
    <>
      <Hero slides={heroSlides} />

      {/* Service times strip */}
      <section className="border-b border-navy-950/10 bg-white">
        <div className="container-site py-10">
          <div className="mb-8 text-center">
            <p className="eyebrow">Gather with us</p>
            <p className="font-display mt-2 text-lg font-medium italic text-navy-800/90">
              “I was glad when they said to me, let us go to the house of the Lord.”
              <span className="ml-2 not-italic text-sm font-semibold uppercase tracking-widest text-gold-600">Psalm 122:1</span>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-3">
          {serviceTimes.map((s) => (
            <div key={s.name} className="flex flex-col items-center gap-2 text-center last:col-span-2 lg:last:col-span-1">
              <span className="text-gold-600">
                <ClockIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold text-navy-950">{s.name}</p>
                <p className="text-sm text-navy-700/80">{s.time}</p>
              </div>
            </div>
          ))}
          </div>
        </div>
      </section>

      {/* Welcome / about teaser */}
      <section className="container-site grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">Who we are</p>
          <h2 className="font-display mt-3 text-3xl font-bold leading-tight text-navy-950 sm:text-4xl">
            A company that keeps watch.
          </h2>
          <p className="mt-5 leading-relaxed text-navy-800/90">
            {site.name} is a global ministry built around intercession. Our intercessors take the
            prayer watches in turns, so that the hours of the day and night are covered and nobody
            stands alone. What began as a circle of intercessors now reaches believers across more
            than 18 nations, and has grown to carry teaching as well as prayer.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              "A ministry of intercession — the watches kept in turn",
              "Rooted in the Word — taught at depth, shared daily",
              "Not a replacement for your local assembly — we strengthen it",
            ].map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm font-medium text-navy-900">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-100">
                  <CheckIcon className="h-3 w-3 text-gold-700" />
                </span>
                {b}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/about" className="btn-outline">
              Our Story <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="/ministries" className="btn-outline">
              Find a Ministry
            </Link>
          </div>
        </div>
        <div className="card relative overflow-hidden p-8 sm:p-10">
          <div
            aria-hidden
            className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold-100"
          />
          <p className="eyebrow relative">This week&apos;s verse</p>
          <blockquote className="font-display relative mt-4 text-2xl font-medium leading-snug text-navy-900 sm:text-[1.7rem]">
            “For where two or three gather in my name, there am I with them.”
          </blockquote>
          <p className="relative mt-4 text-sm font-semibold uppercase tracking-widest text-gold-600">
            Matthew 18:20
          </p>
          <div className="relative mt-8 flex items-center gap-3 border-t border-navy-100 pt-6 text-sm text-navy-700">
            <MapPinIcon className="h-4 w-4 shrink-0 text-gold-600" />
            {site.address}
          </div>
        </div>
      </section>

      {/* Pillars of our faith */}
      <section>
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Arise · Grow · Advance</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
              Built on the Rock.
            </h2>
            <p className="mt-4 text-navy-800/80">
              “Everyone who hears these words of mine and puts them into practice is like a wise
              man who built his house on the rock.” — Matthew 7:24
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {[
              {
                icon: <MinistryIcon name="prayer" />,
                title: "Intercession",
                desc: "Watches kept in turn, with prayer sequences given as training so that a new intercessor is never left to improvise.",
                verse: "Psalm 91",
              },
              {
                icon: <BibleIcon className="h-7 w-7" />,
                title: "Teaching",
                desc: "Scripture taught at depth — the Certificate in Theology, written studies and devotionals shared with the wider group.",
                verse: "Ephesians 4:11",
              },
              {
                icon: <HeartIcon className="h-7 w-7" />,
                title: "Healing",
                desc: "Prayer for the sick and the bound — after the Lord who said “Talitha cumi”, little girl, arise.",
                verse: "Mark 5:41",
              },
              {
                icon: <MinistryIcon name="outreach" />,
                title: "Sending",
                desc: "Believers equipped for the marketplace and for ministry, under mentorship rather than left to work it out alone.",
                verse: "Mark 16:15",
              },
            ].map((p) => (
              <div
                key={p.title}
                className="card p-6"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold-100 text-gold-600">
                  {p.icon}
                </span>
                <h3 className="font-display mt-4 text-lg font-bold text-navy-950">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-700/75">{p.desc}</p>
                <p className="mt-3 text-xs font-bold uppercase tracking-widest text-gold-600">
                  {p.verse}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ministries preview */}
      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Get involved</p>
              <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
                Our ministries
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-navy-700/85">
                “Each of you should use whatever gift you have received to serve others, as faithful
                stewards of God’s grace.” — 1 Peter 4:10
              </p>
            </div>
            <Link
              href="/ministries"
              className="inline-flex items-center gap-2 text-sm font-semibold text-gold-700 hover:text-gold-600"
            >
              View all ministries <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {site.ministries.slice(0, 4).map((m) => (
              <div key={m.name} className="card p-6">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-950 text-gold-400">
                  <MinistryIcon name={m.icon} />
                </span>
                <h3 className="mt-4 font-semibold text-navy-950">{m.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-700/85">{m.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Daily rhythms — devotions, Power Hour, prayer */}
      <section className="container-site pb-4 pt-2 sm:pb-6">
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            {
              href: "/devotions",
              title: "Daily Devotion",
              desc: "Scripture, a word for the day and prayer points — shared every day with our intercessors.",
              cta: "Read today's devotion",
            },
            {
              href: "/power-hour",
              title: "Power Hour",
              desc: "Preaching and teaching every Monday, 8:00–9:00 PM. Catch up on past sessions with audio and posters.",
              cta: "Listen to sessions",
            },
            {
              href: "/healing",
              title: "Healing & Prayer",
              desc: "Send a prayer request to the Healing & Deliverance team and pray the week's intercession points.",
              cta: "Send a request",
            },
          ].map((c) => (
            <Link key={c.href} href={c.href} className="card group p-6 transition-shadow hover:shadow-md">
              <p className="eyebrow">{c.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-navy-700/85">{c.desc}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700 group-hover:text-gold-600">
                {c.cta} <ArrowRightIcon className="h-4 w-4" />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming events (managed in the admin dashboard) */}
      {events.length > 0 && (
        <section className="container-site pb-4 pt-2 sm:pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Mark your calendar</p>
              <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
                Upcoming events
              </h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-2 text-sm font-semibold text-gold-700 hover:text-gold-600"
            >
              All news &amp; events <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <div key={ev.id} className="card p-6">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
                  <CalendarIcon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-semibold text-navy-950">{ev.title}</h3>
                <p className="mt-1 text-sm font-medium text-gold-700">
                  {formatDate(ev.event_date)}
                  {ev.start_time && ` · ${ev.start_time}`}
                </p>
                {ev.location && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-navy-700/80">
                    <MapPinIcon className="h-4 w-4 shrink-0 text-gold-600" /> {ev.location}
                  </p>
                )}
                {ev.description && (
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-navy-700/85">
                    {ev.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Latest news */}
      <section className="container-site py-16 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Stay connected</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950 sm:text-4xl">
              News &amp; events
            </h2>
          </div>
          <Link
            href="/news"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gold-700 hover:text-gold-600"
          >
            All news &amp; events <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {latestPosts.length === 0 ? (
            <p className="text-navy-700/80">News and events will appear here soon.</p>
          ) : (
            latestPosts.map((post) => <PostCard key={post.slug} post={post} />)
          )}
        </div>
      </section>

      {/* Giving CTA */}
      <section className="border-t border-navy-950/10 bg-gold-100">
        <div className="container-site flex flex-col items-start gap-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:py-12">
          <div className="max-w-xl">
            <p className="eyebrow !text-gold-700">Partner with us</p>
            <h2 className="font-display mt-2 text-2xl font-bold text-navy-950 sm:text-3xl">
              Your giving fuels the mission.
            </h2>
            <p className="mt-2 text-sm text-navy-800/80">
              Tithes, offerings and donations help us serve our city and spread the Gospel.
              Give securely online in just a moment.
            </p>
            <p className="font-display mt-3 text-xs font-medium italic text-gold-700">
              “God loves a cheerful giver.” — 2 Corinthians 9:7
            </p>
          </div>
          <Link href="/donate" className="btn-primary shrink-0">
            Give Now <HeartIcon className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
