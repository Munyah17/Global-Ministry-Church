"use client";

import { marked } from "marked";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Post } from "@/lib/posts";

const CATEGORIES = ["News", "Event", "Blog", "Devotional", "Announcement"];

export function PostEditor({ post }: { post?: Post }) {
  const router = useRouter();
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [category, setCategory] = useState(post?.category ?? "News");
  const [date, setDate] = useState((post?.date ?? new Date().toISOString()).slice(0, 10));
  const [published, setPublished] = useState(post?.published ?? true);
  const [content, setContent] = useState(post?.content ?? "");
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const previewHtml = useMemo(
    () => (preview ? (marked.parse(content, { async: false }) as string) : ""),
    [preview, content]
  );

  async function save() {
    setSaving(true);
    setError("");
    const payload = { title, slug, excerpt, category, date, published, content };
    const res = await fetch(post ? `/api/admin/posts/${post.slug}` : "/api/admin/posts", {
      method: post ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Could not save the post.");
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";
  const labelCls = "mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700";

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="card h-fit space-y-4 p-6">
        <div>
          <label className={labelCls} htmlFor="f-title">Title</label>
          <input
            id="f-title"
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Post title"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="f-slug">Slug (URL)</label>
          <input
            id="f-slug"
            className={inputCls}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto-generated from title"
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="f-excerpt">Excerpt</label>
          <textarea
            id="f-excerpt"
            className={inputCls}
            rows={3}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Short summary shown on cards"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="f-cat">Category</label>
            <select
              id="f-cat"
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="f-date">Date</label>
            <input
              id="f-date"
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>
        <label className="flex items-center gap-2.5 text-sm font-medium text-navy-800">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="h-4 w-4 accent-gold-600"
          />
          Publish immediately
        </label>
        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={saving || !title.trim() || !content.trim()}
          className="btn-primary w-full disabled:opacity-50"
        >
          {saving ? "Saving…" : post ? "Save Changes" : "Publish Post"}
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
          <span className="text-xs font-bold uppercase tracking-wider text-navy-700">
            Content (Markdown)
          </span>
          <div className="flex gap-1 rounded-full bg-navy-50 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPreview(false)}
              className={`rounded-full px-3.5 py-1 ${!preview ? "bg-white shadow-sm" : "text-navy-600"}`}
            >
              Write
            </button>
            <button
              type="button"
              onClick={() => setPreview(true)}
              className={`rounded-full px-3.5 py-1 ${preview ? "bg-white shadow-sm" : "text-navy-600"}`}
            >
              Preview
            </button>
          </div>
        </div>
        {preview ? (
          <div
            className="article-body min-h-[420px] p-6"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        ) : (
          <textarea
            className="min-h-[420px] w-full resize-y p-6 font-mono text-sm leading-relaxed outline-none"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={"Write your article in Markdown…\n\n## Heading\nParagraph text.\n\n- Bullet point"}
          />
        )}
      </div>
    </div>
  );
}
