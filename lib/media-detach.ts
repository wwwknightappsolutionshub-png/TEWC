import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { media, posts, siteSettings } from "@/drizzle/schema";

/** Clears FK references so a media row can be deleted without constraint errors. */
export async function detachMediaReferences(mediaId: string): Promise<void> {
  await db.update(posts).set({ featuredMediaId: null }).where(eq(posts.featuredMediaId, mediaId));
  await db.update(posts).set({ ogMediaId: null }).where(eq(posts.ogMediaId, mediaId));
  await db.update(posts).set({ podcastMediaId: null }).where(eq(posts.podcastMediaId, mediaId));
  await db
    .update(siteSettings)
    .set({ insightsHeroMediaId: null })
    .where(eq(siteSettings.insightsHeroMediaId, mediaId));
  await db
    .update(siteSettings)
    .set({ seoDefaultOgMediaId: null })
    .where(eq(siteSettings.seoDefaultOgMediaId, mediaId));
}

export function isPgForeignKeyViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: string }).code;
  if (code === "23503") return true;
  const message = error instanceof Error ? error.message : String(error);
  return /foreign key constraint/i.test(message);
}