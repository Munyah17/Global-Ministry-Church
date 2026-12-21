import type { Metadata } from "next";
import { BibleIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { PostCard } from "@/components/post-card";
import { BLOG_CATEGORIES, getPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Devotionals, teachings and reflections from Talitha Cumi Global Ministries.",
};

export default function BlogPage() {
  const posts = getPosts().filter((p) => BLOG_CATEGORIES.includes(p.category));

  return (
    <>
      <PageHeader
        eyebrow="Blog"
        title="Devotionals & teachings."
        intro="Short reads to build your faith — devotionals, teachings and reflections from our pastors and team."
      />
      <section className="container-site py-16 sm:py-20">
        {posts.length === 0 ? (
          <p className="text-navy-700/80">
            Articles will appear here soon — check back for devotionals and teachings.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        )}
      </section>

      {/* Teaching & resources */}
      <section className="bg-navy-50">
        <div className="container-site py-16 sm:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">Teaching &amp; resources</p>
            <h2 className="font-display mt-3 text-3xl font-bold text-navy-950">
              What we put in people&apos;s hands
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-navy-700/85">
              Our teaching is written down so that it can be studied slowly, carried home, and used
              by someone who was not in the room when it was given.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                tag: "Tome",
                title: "Death and Life Are in the Power of the Tongue",
                body: "A panoramic biblical theology of Christian speech: six parts, forty-one chapters, with a Hebrew and Greek vocabulary, study questions for six sessions, and the Kingdom Principles gathered at the end.",
              },
              {
                tag: "Point of entry",
                title: "The Hand, the Word, and the Meal",
                body: "A short study of Mark 5:21–43 — the chapter the ministry is named from — with eight words for the walk, a practice for whoever is due to minister, and questions for a small circle.",
              },
              {
                tag: "For the watches",
                title: "Watch devotionals & prayer sequences",
                body: "Written for each watch and shared with the intercessors, in the cadence they already pray in.",
              },
              {
                tag: "Handouts",
                title: "ABIDE",
                body: "Teaching handouts for the wider group, written to be read in one sitting and discussed in another.",
              },
              {
                tag: "Governance",
                title: "Covenant of Conduct",
                body: "Our leadership code, written as a covenant rather than a corporate policy, and reflecting what this house actually teaches and confesses. Leaders and intercessors are trained on it.",
              },
              {
                tag: "Worship",
                title: "Songs of the Watches",
                body: "A cycle of songs following the watches and their declarations, with a processional and a recessional, for ministries that sing their way through the hours.",
              },
            ].map((r) => (
              <div key={r.title} className="card p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-950 text-gold-400">
                  <BibleIcon className="h-5 w-5" />
                </span>
                <p className="mt-4 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-gold-600">
                  {r.tag}
                </p>
                <h3 className="font-display mt-1.5 text-lg font-bold leading-snug text-navy-950">
                  {r.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-700/85">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
