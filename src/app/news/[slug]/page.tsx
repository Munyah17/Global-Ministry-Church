import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarIcon } from "@/components/icons";
import { formatDate } from "@/components/post-card";
import { renderMarkdown } from "@/lib/markdown";
import { getPost, getPosts } from "@/lib/posts";
import { site } from "@/lib/site";

type Params = { slug: string };

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: { title: post.title, description: post.excerpt, type: "article" },
  };
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const html = renderMarkdown(post.content);

  return (
    <article>
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(60% 80% at 80% 20%, rgba(226,160,32,0.35), transparent)",
          }}
        />
        <div className="container-site relative max-w-4xl py-14 sm:py-20">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full bg-gold-500/20 px-3 py-1 font-semibold text-gold-300">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1.5 text-white/60">
              <CalendarIcon className="h-3.5 w-3.5" />
              {formatDate(post.date)}
            </span>
          </div>
          <h1 className="font-display mt-5 text-4xl font-bold leading-tight sm:text-5xl">
            {post.title}
          </h1>
          {post.excerpt && <p className="mt-4 max-w-2xl text-lg text-white/70">{post.excerpt}</p>}
        </div>
      </section>

      <div className="container-site max-w-4xl py-12 sm:py-16">
        <div
          className="article-body"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <div className="mt-14 border-t border-navy-100 pt-8">
          <Link
            href="/news"
            className="text-sm font-semibold text-gold-700 hover:text-gold-600"
          >
            ← Back to News &amp; Events
          </Link>
          <p className="mt-6 text-xs text-navy-700/60">
            © {new Date().getFullYear()} {site.name}. This content is the property of{" "}
            {site.name} and may not be reproduced without permission.
          </p>
        </div>
      </div>
    </article>
  );
}
