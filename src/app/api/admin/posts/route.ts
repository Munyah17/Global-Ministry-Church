import { NextResponse } from "next/server";
import { logAdminAction } from "@/lib/admin-service";
import { adminHasPermission } from "@/lib/admin-access";
import { getPosts, savePost, slugify, storageWritable } from "@/lib/posts";

export async function GET() {
  if (!(await adminHasPermission("posts.view"))) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const posts = getPosts(true).map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    date: p.date,
    category: p.category,
    published: p.published,
  }));
  return NextResponse.json({ posts, writable: storageWritable() });
}

export async function POST(req: Request) {
  if (!(await adminHasPermission("posts.create"))) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  if (!storageWritable()) {
    return NextResponse.json(
      {
        error:
          "Storage is read-only on this host. File-based editing works locally or on a self-hosted server.",
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body?.title || !body?.content) {
    return NextResponse.json({ error: "Title and content are required." }, { status: 400 });
  }

  if (body.published !== false && !(await adminHasPermission("posts.publish"))) {
    return NextResponse.json({ error: "You do not have permission to publish posts." }, { status: 403 });
  }

  const post = savePost({
    slug: slugify(body.slug || body.title),
    title: String(body.title).trim(),
    excerpt: String(body.excerpt ?? "").trim(),
    date: body.date || new Date().toISOString(),
    category: String(body.category ?? "News").trim(),
    published: body.published !== false,
    content: String(body.content),
  });

  await logAdminAction({
    action: "create",
    entity: "posts",
    entityId: post.slug,
    summary: post.title,
  });
  return NextResponse.json({ post });
}
