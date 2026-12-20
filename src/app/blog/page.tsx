import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PostCard } from "@/components/post-card";
import { BLOG_CATEGORIES, getPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Devotionals, teachings and reflections from Global Ministry Church.",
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
    </>
  );
}
