import { NextResponse } from "next/server";
import { listCategories } from "@/lib/posts";
import { withDb } from "@/lib/api-error";
import { withPublicCache } from "@/lib/api-cache";

export async function GET() {
  return withDb(async () => {
    const items = await listCategories({ publishedOnly: true });
    return NextResponse.json(
      {
        items: items.map((c) => ({
          name: c.name,
          slug: c.slug,
          metaTitle: c.metaTitle,
          metaDescription: c.metaDescription,
          url: `/insights/category/${c.slug}`,
        })),
      },
      withPublicCache(),
    );
  });
}