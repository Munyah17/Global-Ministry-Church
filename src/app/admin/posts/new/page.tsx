import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { PostEditor } from "@/components/admin/post-editor";
import { adminRole } from "@/lib/auth";

export default async function NewPostPage() {
  const role = (await adminRole()) ?? "editor";
  return (
    <AdminGuard permission="posts.create">
      <AdminNav role={role} />
      <div className="container-site py-10">
        <h1 className="font-display mb-8 text-3xl font-bold text-navy-950">New post</h1>
        <PostEditor />
      </div>
    </AdminGuard>
  );
}
