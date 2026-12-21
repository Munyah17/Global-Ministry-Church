import type { Metadata } from "next";
import { MapPinIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { PostCard, formatDate } from "@/components/post-card";
import { getUpcomingEvents } from "@/lib/content";
import { BLOG_CATEGORIES, getPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "News & Events",
  description: "Latest news, announcements, devotionals and upcoming events.",
};

export default async function NewsPage() {
  const posts = getPosts().filter((p) => !BLOG_CATEGORIES.includes(p.category));
  const events = await getUpcomingEvents(12);

  return (
    <>
      <PageHeader
        eyebrow="News & events"
        title="What's happening in the family."
        intro="Announcements, devotionals and upcoming events — stay in the loop."
      />

      {events.length > 0 && (
        <section className="container-site pt-14 sm:pt-16">
          <h2 className="font-display text-2xl font-bold text-navy-950">Upcoming events</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <div key={ev.id} className="card p-6">
                <p className="text-xs font-bold uppercase tracking-widest text-gold-600">
                  {formatDate(ev.event_date)}
                  {ev.start_time && ` · ${ev.start_time}`}
                </p>
                <h3 className="mt-2 font-semibold text-navy-950">{ev.title}</h3>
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

      <section className="container-site py-16 sm:py-20">
        {posts.length === 0 ? (
          <p className="text-navy-700/80">
            There are no posts yet — check back soon for news and upcoming events.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
