import Link from "next/link";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { FilterPills } from "@/components/admin/filter-pills";
import { PostTable } from "@/components/admin/post-table";
import { adminRole } from "@/lib/auth";
import { getPosts, storageWritable } from "@/lib/posts";

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ f?: string }>;
}) {
  const { f } = await searchParams;
  const filter = f === "published" || f === "draft" ? f : "all";
  const posts = getPosts(true).filter((p) =>
    filter === "published" ? p.published : filter === "draft" ? !p.published : true
  );
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="posts.view">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-navy-950">Posts</h1>
            <p className="mt-1 text-sm text-navy-700/75">
              Write and manage News &amp; Events articles.
            </p>
          </div>
          <Link href="/admin/posts/new" className="btn-primary">
            + New Post
          </Link>
        </div>

        {!storageWritable() && (
          <p className="mt-5 rounded-xl border border-gold-500/50 bg-gold-100/60 px-4 py-3 text-sm text-navy-800">
            <strong>Note:</strong> this deployment has read-only storage, so saving is disabled.
            Post editing works when running locally or on a self-hosted server — or connect a
            hosted database to enable editing in production.
          </p>
        )}

        <div className="mt-8 space-y-4">
          <FilterPills
            base="/admin/posts"
            current={filter}
            options={[["all", "All"], ["published", "Published"], ["draft", "Drafts"]]}
          />
          <PostTable posts={posts} writable={storageWritable()} />
        </div>
      </div>
    </AdminGuard>
  );
}
