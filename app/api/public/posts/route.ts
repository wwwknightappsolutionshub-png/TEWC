import { NextResponse } from "next/server";
import { listPublishedForSite } from "@/lib/posts";
import { withDb } from "@/lib/api-error";
import { withPublicCache } from "@/lib/api-cache";

export async function GET(request: Request) {
  return withDb(async () => {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const limit = Math.min(48, Math.max(1, Number(searchParams.get("limit") ?? 12)));
    const category = searchParams.get("category");
    const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

    let rows = await listPublishedForSite();
    if (category) rows = rows.filter((r) => r.categorySlug === category);
    if (q) {
      rows = rows.filter((p) => {
        const blob = `${p.title} ${p.excerpt} ${p.searchText ?? ""}`.toLowerCase();
        return blob.includes(q);
      });
    }

    const total = rows.length;
    const start = (page - 1) * limit;
    const items = rows.slice(start, start + limit).map((p) => ({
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
    }));

    return NextResponse.json(
      {
        items,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
      withPublicCache(),
    );
  });
}