import { NextResponse } from "next/server";
import { getPublishedBySlug } from "@/lib/posts";
import { withDb } from "@/lib/api-error";
import { withPublicCache } from "@/lib/api-cache";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  return withDb(async () => {
  const { slug } = await params;
  const post = await getPublishedBySlug(slug);
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    bodyHtml: post.bodyHtml,
    category: { name: post.categoryName },
    author: { name: post.authorName },
    publishedAt: post.publishedAt?.toISOString() ?? null,
    readTimeMinutes: post.readTimeMinutes,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    ogImage: post.ogImageUrl ? { url: post.ogImageUrl } : null,
  }, withPublicCache());
  });
}