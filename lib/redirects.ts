import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { redirects } from "@/drizzle/schema";

export async function getRedirectTarget(fromSlug: string): Promise<string | null> {
  const rows = await db
    .select({ toSlug: redirects.toSlug })
    .from(redirects)
    .where(eq(redirects.fromSlug, fromSlug))
    .limit(1);
  return rows[0]?.toSlug ?? null;
}

export async function upsertRedirect(fromSlug: string, toSlug: string): Promise<void> {
  if (fromSlug === toSlug) return;
  await db
    .insert(redirects)
    .values({ fromSlug, toSlug })
    .onConflictDoUpdate({
      target: redirects.fromSlug,
      set: { toSlug },
    });
}