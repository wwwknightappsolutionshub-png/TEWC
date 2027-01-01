import { count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { categories, posts } from "@/drizzle/schema";
import { revalidateInsights } from "@/lib/revalidate-insights";

export function revalidateCategoryPaths(slug?: string) {
  revalidateInsights();
  revalidatePath("/permission/categories");
  if (slug) {
    revalidatePath(`/insights/category/${slug}`, "page");
  }
}

export async function setCategoryPublished(id: string, isPublished: boolean) {
  const row = await db
    .select({ slug: categories.slug })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);
  const slug = row[0]?.slug;
  if (!slug) return { ok: false as const, error: "not_found" as const };

  await db.update(categories).set({ isPublished }).where(eq(categories.id, id));
  revalidateCategoryPaths(slug);
  return { ok: true as const, slug };
}

export async function deleteCategoryById(id: string) {
  const [{ value }] = await db
    .select({ value: count() })
    .from(posts)
    .where(eq(posts.categoryId, id));
  if (value > 0) return { ok: false as const, error: "has_posts" as const };

  const row = await db
    .select({ slug: categories.slug })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);
  await db.delete(categories).where(eq(categories.id, id));
  revalidateCategoryPaths(row[0]?.slug);
  return { ok: true as const };
}