import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { cache } from "react";

export const BLOG_CATEGORIES = ["Blog", "Devotional"];

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  date: string; // ISO
  category: string;
  published: boolean;
  content: string; // markdown
};

const POSTS_DIR = path.join(process.cwd(), "content", "blog");

function parsePost(file: string): Post | null {
  const raw = fs.readFileSync(path.join(POSTS_DIR, file), "utf8");
  const { data, content } = matter(raw);
  return {
    slug: file.replace(/\.md$/, ""),
    title: String(data.title ?? "Untitled"),
    excerpt: String(data.excerpt ?? ""),
    date: String(data.date ?? new Date().toISOString()),
    category: String(data.category ?? "News"),
    published: data.published !== false,
    content,
  };
}

export const getPosts = cache((includeDrafts = false): Post[] => {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map(parsePost)
    .filter((p): p is Post => !!p && (includeDrafts || p.published))
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));
});

export const getPost = cache((slug: string, includeDrafts = false) =>
  getPosts(includeDrafts).find((p) => p.slug === slug) ?? null
);

function serialise(post: Post) {
  const fm = [
    "---",
    `title: ${JSON.stringify(post.title)}`,
    `excerpt: ${JSON.stringify(post.excerpt)}`,
    `date: "${post.date}"`,
    `category: ${JSON.stringify(post.category)}`,
    `published: ${post.published}`,
    "---",
    "",
  ].join("\n");
  return fm + post.content.trim() + "\n";
}

export function storageWritable(): boolean {
  try {
    fs.accessSync(POSTS_DIR, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80) || "untitled";
}

export function savePost(post: Post, originalSlug?: string): Post {
  const slug = post.slug || slugify(post.title);
  if (originalSlug && originalSlug !== slug) {
    const oldPath = path.join(POSTS_DIR, `${originalSlug}.md`);
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }
  fs.writeFileSync(path.join(POSTS_DIR, `${slug}.md`), serialise({ ...post, slug }));
  return { ...post, slug };
}

export function deletePost(slug: string) {
  const file = path.join(POSTS_DIR, `${slug}.md`);
  if (fs.existsSync(file)) fs.unlinkSync(file);
}
