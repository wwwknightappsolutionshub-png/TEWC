import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, posts } from "@/drizzle/schema";

export type CategoryAdminRow = {
  id: string;
  name: string;
  slug: string;
  metaTitle: string | null;
  metaDescription: string | null;
  isPublished: boolean;
  sortOrder: number;
  postCount: number;
};

export async function listCategoriesForAdmin(): Promise<CategoryAdminRow[]> {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      metaTitle: categories.metaTitle,
      metaDescription: categories.metaDescription,
      isPublished: categories.isPublished,
      sortOrder: categories.sortOrder,
      postCount: sql<number>`cast(count(${posts.id}) as int)`,
    })
    .from(categories)
    .leftJoin(posts, eq(posts.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder));
}

export async function getCategoryById(id: string) {
  const row = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return row[0] ?? null;
}

export async function getCategoryBySlug(slug: string, options?: { includeUnpublished?: boolean }) {
  const row = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  const category = row[0];
  if (!category) return null;
  if (!category.isPublished && !options?.includeUnpublished) return null;
  return category;
}