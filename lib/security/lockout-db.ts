import { and, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { rateLimitBuckets } from "@/drizzle/schema";

/** Lock after threshold failures until windowEnd (used for 12h account / IP blocks). */
export async function isAuthLocked(
  bucketKey: string,
  action: string,
  threshold: number,
): Promise<boolean> {
  const now = new Date();
  const row = await db
    .select()
    .from(rateLimitBuckets)
    .where(and(eq(rateLimitBuckets.bucketKey, bucketKey), eq(rateLimitBuckets.action, action)))
    .limit(1);
  const hit = row[0];
  if (!hit) return false;
  if (hit.windowEnd <= now) return false;
  return hit.hits >= threshold;
}

export async function recordAuthFailure(
  bucketKey: string,
  action: string,
  threshold: number,
  lockSeconds: number,
): Promise<{ locked: boolean; hits: number }> {
  const now = new Date();
  const existing = await db
    .select()
    .from(rateLimitBuckets)
    .where(and(eq(rateLimitBuckets.bucketKey, bucketKey), eq(rateLimitBuckets.action, action)))
    .limit(1);

  const row = existing[0];
  if (!row || row.windowEnd <= now) {
    const windowEnd = new Date(now.getTime() + lockSeconds * 1000);
    const hits = 1;
    if (row) {
      await db
        .update(rateLimitBuckets)
        .set({ hits, windowStart: now, windowEnd })
        .where(eq(rateLimitBuckets.id, row.id));
    } else {
      try {
        await db.insert(rateLimitBuckets).values({
          bucketKey,
          action,
          hits,
          windowStart: now,
          windowEnd,
        });
      } catch {
        /* race */
      }
    }
    return { locked: hits >= threshold, hits };
  }

  const hits = row.hits + 1;
  let windowEnd = row.windowEnd;
  if (hits >= threshold) {
    windowEnd = new Date(now.getTime() + lockSeconds * 1000);
  }
  await db
    .update(rateLimitBuckets)
    .set({ hits, windowEnd })
    .where(eq(rateLimitBuckets.id, row.id));
  return { locked: hits >= threshold, hits };
}

export async function clearAuthLock(bucketKey: string, action: string): Promise<void> {
  await db
    .delete(rateLimitBuckets)
    .where(and(eq(rateLimitBuckets.bucketKey, bucketKey), eq(rateLimitBuckets.action, action)));
}

export async function lockedRetryAfterSec(
  bucketKey: string,
  action: string,
  threshold: number,
): Promise<number> {
  const now = new Date();
  const row = await db
    .select()
    .from(rateLimitBuckets)
    .where(
      and(
        eq(rateLimitBuckets.bucketKey, bucketKey),
        eq(rateLimitBuckets.action, action),
        gt(rateLimitBuckets.windowEnd, now),
      ),
    )
    .limit(1);
  const hit = row[0];
  if (!hit || hit.hits < threshold) return 0;
  return Math.max(1, Math.ceil((hit.windowEnd.getTime() - now.getTime()) / 1000));
}