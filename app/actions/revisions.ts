"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { postRevisions, posts } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { lexicalJsonToDerived, readTimeMinutes } from "@/lib/lexical-server";
import { sanitizePostHtml } from "@/lib/sanitize";
import { insertPostRevision } from "@/lib/revisions";

type Snapshot = {
  title?: string;
  slug?: string;
  excerpt?: string;
  body?: unknown;
  bodyHtml?: string;
};

export async function restoreRevisionAction(
  revisionId: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to restore revisions." };

  const rows = await db
    .select()
    .from(postRevisions)
    .where(eq(postRevisions.id, revisionId))
    .limit(1);
  const rev = rows[0];
  if (!rev) return { error: "Revision not found." };

  const snap = rev.snapshot as Snapshot;
  const body = snap.body ?? {};
  const derived = lexicalJsonToDerived(body);
  const bodyHtml = sanitizePostHtml(snap.bodyHtml ?? derived.bodyHtml);
  const searchText = derived.searchText;
  const now = new Date();

  await db
    .update(posts)
    .set({
      title: snap.title ?? "Untitled",
      slug: snap.slug ?? "untitled",
      excerpt: snap.excerpt ?? "",
      body,
      bodyHtml,
      searchText,
      readTimeMinutes: readTimeMinutes(searchText),
      updatedAt: now,
    })
    .where(eq(posts.id, rev.postId));

  await insertPostRevision(
    rev.postId,
    { title: snap.title, slug: snap.slug, excerpt: snap.excerpt, body, bodyHtml, restoredFrom: revisionId },
    user.id,
  );

  revalidatePath(`/permission/posts/${rev.postId}`);
  revalidatePath("/insights");
  return { ok: true };
}