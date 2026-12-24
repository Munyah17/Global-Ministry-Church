import { NextResponse } from "next/server";
import { logAdminAction } from "@/lib/admin-service";
import { isAdmin } from "@/lib/auth";
import { deletePost, getPost, savePost, slugify, storageWritable } from "@/lib/posts";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const { slug } = await ctx.params;
  const post = getPost(slug, true);
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ post });
}

export async function PUT(req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  if (!storageWritable()) {
    return NextResponse.json({ error: "Storage is read-only on this host." }, { status: 503 });
  }
  const { slug } = await ctx.params;
  const existing = getPost(slug, true);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body?.title || !body?.content) {
    return NextResponse.json({ error: "Title and content are required." }, { status: 400 });
  }

  const post = savePost(
    {
      slug: body.slug ? slugify(body.slug) : slug,
      title: String(body.title).trim(),
      excerpt: String(body.excerpt ?? "").trim(),
      date: body.date || existing.date,
      category: String(body.category ?? "News").trim(),
      published: body.published !== false,
      content: String(body.content),
    },
    slug
  );

  await logAdminAction({
    action: "update",
    entity: "posts",
    entityId: post.slug,
    summary: post.title,
  });
  return NextResponse.json({ post });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  if (!storageWritable()) {
    return NextResponse.json({ error: "Storage is read-only on this host." }, { status: 503 });
  }
  const { slug } = await ctx.params;
  deletePost(slug);
  await logAdminAction({ action: "delete", entity: "posts", entityId: slug });
  return NextResponse.json({ ok: true });
}
