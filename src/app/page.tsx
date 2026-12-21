import Link from "next/link";
import { Hero } from "@/components/hero";
import { ArrowRightIcon, BibleIcon, CheckIcon, ClockIcon, HeartIcon, MapPinIcon, MinistryIcon } from "@/components/icons";
import { PostCard } from "@/components/post-card";
import { getPosts } from "@/lib/posts";
import { site } from "@/lib/site";

export default function Home() {
  const latestPosts = getPosts().slice(0, 3);

  return (
    <>
      <Hero />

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
          <div className="grid gap-6 sm:grid-cols-3">
          {site.serviceTimes.map((s) => (
            <div key={s.name} className="flex items-start gap-3">
              <span className="mt-0.5 text-gold-600">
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
            One church family, sent to the nations.
          </h2>
          <p className="mt-5 leading-relaxed text-navy-800/90">
            For years, {site.name} has been a lighthouse in our city — a place where the Gospel of
            Jesus Christ is preached with clarity, worship flows from the heart, and the Holy Spirit
            transforms lives. Whether you are exploring faith for the first time, returning to God,
            or looking for a church to call home — there is a seat saved for you.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              "Jesus Christ is Lord — salvation by grace through faith",
              "The Bible is our foundation — God's living Word",
              "Every person matters to God — you are welcome here",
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
      <section className="bg-navy-950 text-white">
        <div className="container-site py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow !text-gold-400">Anchored in Christ</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
              Built on the Rock.
            </h2>
            <p className="mt-4 text-white/70">
              “Everyone who hears these words of mine and puts them into practice is like a wise
              man who built his house on the rock.” — Matthew 7:24
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
            {[
              {
                icon: <MinistryIcon name="music" />,
                title: "Worship",
                desc: "Lifting high the name of Jesus in Spirit and in truth.",
                verse: "John 4:24",
              },
              {
                icon: <BibleIcon className="h-7 w-7" />,
                title: "The Word",
                desc: "Grounded in Scripture — taught with clarity, lived with conviction.",
                verse: "2 Timothy 3:16",
              },
              {
                icon: <MinistryIcon name="prayer" />,
                title: "Prayer",
                desc: "A house of prayer for all people — standing in the gap together.",
                verse: "Isaiah 56:7",
              },
              {
                icon: <MinistryIcon name="outreach" />,
                title: "Mission",
                desc: "Sent into our city and the nations to make disciples of Jesus.",
                verse: "Matthew 28:19",
              },
            ].map((p) => (
              <div
                key={p.title}
                className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 transition-colors hover:bg-white/10"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold-500/15 text-gold-400">
                  {p.icon}
                </span>
                <h3 className="font-display mt-4 text-lg font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{p.desc}</p>
                <p className="mt-3 text-xs font-bold uppercase tracking-widest text-gold-400">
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
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(50% 80% at 20% 20%, rgba(201,162,39,0.35), transparent)",
          }}
        />
        <div className="container-site relative flex flex-col items-start gap-6 py-16 sm:flex-row sm:items-center sm:justify-between sm:py-20">
          <div className="max-w-xl">
            <p className="eyebrow !text-gold-400">Partner with us</p>
            <h2 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
              Your giving fuels the mission.
            </h2>
            <p className="mt-3 text-white/75">
              Tithes, offerings and donations help us serve our city and spread the Gospel.
              Give securely online in just a moment.
            </p>
            <p className="font-display mt-4 text-sm font-medium italic text-gold-300">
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
