import { and, eq, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { posts } from "@/drizzle/schema";
import { clearOtherFeatured } from "@/lib/posts";
import { revalidateInsightsMany } from "@/lib/revalidate-insights";
import { emailSubscribersAboutPublishedPost } from "@/lib/mailing-list/notify-published-post";

export async function publishDueScheduledPosts(): Promise<number> {
  const now = new Date();
  const due = await db
    .select({ id: posts.id, slug: posts.slug, isFeatured: posts.isFeatured })
    .from(posts)
    .where(and(eq(posts.status, "scheduled"), lte(posts.scheduledAt, now)));

  for (const row of due) {
    if (row.isFeatured) await clearOtherFeatured(row.id);
    await db
      .update(posts)
      .set({
        status: "published",
        publishedAt: now,
        updatedAt: now,
      })
      .where(eq(posts.id, row.id));
  }

  if (due.length > 0) {
    revalidateInsightsMany(due.map((row) => row.slug));
    for (const row of due) {
      void emailSubscribersAboutPublishedPost(row.id);
    }
  }

  return due.length;
}