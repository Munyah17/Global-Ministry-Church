import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PostCard } from "@/components/post-card";
import { BLOG_CATEGORIES, getPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "News & Events",
  description: "Latest news, announcements, devotionals and upcoming events.",
};

export default function NewsPage() {
  const posts = getPosts().filter((p) => !BLOG_CATEGORIES.includes(p.category));

  return (
    <>
      <PageHeader
        eyebrow="News & events"
        title="What's happening in the family."
        intro="Announcements, devotionals and upcoming events — stay in the loop."
      />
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
