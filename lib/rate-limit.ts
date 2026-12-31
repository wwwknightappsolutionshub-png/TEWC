import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { rateLimitBuckets } from "@/drizzle/schema";
import { hashIp } from "@/lib/client-ip";

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

export async function enforceRateLimit(
  ip: string,
  action: string,
  maxHits: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const bucketKey = hashIp(ip);
  const now = new Date();
  const existing = await db
    .select()
    .from(rateLimitBuckets)
    .where(and(eq(rateLimitBuckets.bucketKey, bucketKey), eq(rateLimitBuckets.action, action)))
    .limit(1);

  const row = existing[0];
  if (!row || row.windowEnd <= now) {
    const windowEnd = new Date(now.getTime() + windowSec * 1000);
    if (row) {
      await db
        .update(rateLimitBuckets)
        .set({ hits: 1, windowStart: now, windowEnd })
        .where(eq(rateLimitBuckets.id, row.id));
    } else {
      try {
        await db.insert(rateLimitBuckets).values({
          bucketKey,
          action,
          hits: 1,
          windowStart: now,
          windowEnd,
        });
      } catch {
        /* race: retry read */
      }
    }
    return { ok: true };
  }

  if (row.hits >= maxHits) {
    const retryAfterSec = Math.max(1, Math.ceil((row.windowEnd.getTime() - now.getTime()) / 1000));
    return { ok: false, retryAfterSec };
  }

  await db
    .update(rateLimitBuckets)
    .set({ hits: row.hits + 1 })
    .where(eq(rateLimitBuckets.id, row.id));
  return { ok: true };
}

/** Best-effort cleanup of expired buckets (call occasionally). */
export async function pruneRateLimitBuckets(): Promise<void> {
  const now = new Date();
  await db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.windowEnd, now));
}