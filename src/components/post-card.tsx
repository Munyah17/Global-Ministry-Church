import Link from "next/link";
import type { Post } from "@/lib/posts";
import { ArrowRightIcon, CalendarIcon } from "./icons";

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function PostCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/news/${post.slug}`}
      className="card group flex flex-col p-6 transition-shadow hover:shadow-md"
    >
      <div className="flex items-center gap-3 text-xs">
        <span className="rounded-full bg-gold-100 px-3 py-1 font-semibold text-gold-700">
          {post.category}
        </span>
        <span className="inline-flex items-center gap-1.5 text-navy-700/70">
          <CalendarIcon className="h-3.5 w-3.5" />
          {formatDate(post.date)}
        </span>
      </div>
      <h3 className="font-display mt-4 text-xl font-bold leading-snug text-navy-950 group-hover:text-gold-700">
        {post.title}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-700/85">{post.excerpt}</p>
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-700">
        Read more
        <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
