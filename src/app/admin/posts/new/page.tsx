import { AdminGuard } from "@/components/admin/guard";
import { AdminNav } from "@/components/admin/admin-nav";
import { PostEditor } from "@/components/admin/post-editor";

export default function NewPostPage() {
  return (
    <AdminGuard>
      <AdminNav />
      <div className="container-site py-10">
        <h1 className="font-display mb-8 text-3xl font-bold text-navy-950">New post</h1>
        <PostEditor />
      </div>
    </AdminGuard>
  );
}
