import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { postRevisions } from "@/drizzle/schema";

export async function insertPostRevision(
  postId: string,
  snapshot: Record<string, unknown>,
  createdBy: string,
) {
  await db.insert(postRevisions).values({
    postId,
    snapshot,
    createdBy,
  });
}

export async function listPostRevisions(postId: string, limit = 5) {
  return db
    .select({
      id: postRevisions.id,
      createdAt: postRevisions.createdAt,
    })
    .from(postRevisions)
    .where(eq(postRevisions.postId, postId))
    .orderBy(desc(postRevisions.createdAt))
    .limit(limit);
}