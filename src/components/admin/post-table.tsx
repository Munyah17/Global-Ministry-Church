"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Post } from "@/lib/posts";
import { ConfirmActionButton } from "./confirm-action-button";
import { formatDate } from "../post-card";
import { EditIcon, EyeIcon, TrashIcon } from "../icons";

export function PostTable({ posts, writable }: { posts: Post[]; writable: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function remove(slug: string) {
    setBusy(slug);
    setError("");
    const res = await fetch(`/api/admin/posts/${slug}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Could not delete the post.");
    }
    setBusy(null);
    router.refresh();
  }

  if (posts.length === 0) {
    return (
      <div className="card p-10 text-center">
        <p className="text-navy-700/80">
          No posts yet. Click <strong>New Post</strong> to publish your first article.
        </p>
      </div>
    );
  }

  return (
    <>
      {error && (
        <p className="mb-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <div className="card overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b border-navy-100 bg-navy-50/60 text-xs uppercase tracking-wider text-navy-700">
            <th className="px-5 py-3.5 font-semibold">Post</th>
            <th className="hidden px-5 py-3.5 font-semibold sm:table-cell">Category</th>
            <th className="hidden px-5 py-3.5 font-semibold md:table-cell">Date</th>
            <th className="px-5 py-3.5 font-semibold">Status</th>
            <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-100">
          {posts.map((p) => (
            <tr key={p.slug} className="align-middle">
              <td className="px-5 py-4">
                <p className="font-semibold text-navy-950">{p.title}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-navy-700/70">{p.excerpt}</p>
              </td>
              <td className="hidden px-5 py-4 sm:table-cell">
                <span className="rounded-full bg-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-700">
                  {p.category}
                </span>
              </td>
              <td className="hidden px-5 py-4 text-navy-700/80 md:table-cell">
                {formatDate(p.date)}
              </td>
              <td className="px-5 py-4">
                {p.published ? (
                  <span className="text-xs font-semibold text-green-700">Published</span>
                ) : (
                  <span className="text-xs font-semibold text-navy-500">Draft</span>
                )}
              </td>
              <td className="px-5 py-4">
                <div className="flex items-center justify-end gap-1">
                  <Link
                    href={`/news/${p.slug}`}
                    title="View"
                    className="rounded-lg p-2 text-navy-600 hover:bg-navy-100"
                  >
                    <EyeIcon className="h-4.5 w-4.5" />
                  </Link>
                  <Link
                    href={`/admin/posts/${p.slug}`}
                    title="Edit"
                    className="rounded-lg p-2 text-navy-600 hover:bg-navy-100"
                  >
                    <EditIcon className="h-4.5 w-4.5" />
                  </Link>
                  <ConfirmActionButton
                    title="Delete post?"
                    message={`Delete “${p.title}”? This cannot be undone.`}
                    confirmLabel="Delete"
                    disabled={!writable || busy === p.slug}
                    buttonLabel={`Delete ${p.title}`}
                    onConfirm={() => remove(p.slug)}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    <TrashIcon className="h-4.5 w-4.5" />
                  </ConfirmActionButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </>
  );
}
