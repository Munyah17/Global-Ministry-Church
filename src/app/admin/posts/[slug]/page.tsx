import { notFound } from "next/navigation";
import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { PostEditor } from "@/components/admin/post-editor";
import { adminRole } from "@/lib/auth";
import { getPost } from "@/lib/posts";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const role = (await adminRole()) ?? "editor";
  const post = getPost(slug, true);
  if (!post) notFound();

  return (
    <AdminGuard permission="posts.edit">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display mb-8 text-3xl font-bold text-navy-950">Edit post</h1>
        <PostEditor post={post} />
      </div>
    </AdminGuard>
  );
}
