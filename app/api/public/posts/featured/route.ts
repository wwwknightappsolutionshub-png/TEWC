import { NextResponse } from "next/server";
import { getFeaturedPublished } from "@/lib/posts";
import { withDb } from "@/lib/api-error";
import { withPublicCache } from "@/lib/api-cache";

export async function GET() {
  return withDb(async () => {
  const p = await getFeaturedPublished();
  if (!p) return NextResponse.json({ item: null }, withPublicCache());
  return NextResponse.json({
    item: {
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: { name: p.categoryName, slug: p.categorySlug },
      coverType: p.coverType,
      coverTheme: p.coverTheme,
      featuredImage: p.featuredImageUrl
        ? { url: p.featuredImageUrl, alt: p.featuredImageAlt ?? "" }
        : null,
      publishedAt: p.publishedAt?.toISOString() ?? null,
      readTimeMinutes: p.readTimeMinutes,
    },
  }, withPublicCache());
  });
}