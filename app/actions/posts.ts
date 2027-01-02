"use server";

import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { posts } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { lexicalJsonToDerived, readTimeMinutes } from "@/lib/lexical-server";
import { sanitizePostHtml } from "@/lib/sanitize";
import { clearOtherFeatured } from "@/lib/posts";
import { upsertRedirect } from "@/lib/redirects";
import { insertPostRevision } from "@/lib/revisions";
import { revalidatePath } from "next/cache";
import { persistSortOrder } from "@/lib/sort-order";
import { revalidateInsights } from "@/lib/revalidate-insights";
import { ensureFeaturedMediaDimensions } from "@/lib/featured-image-crop";
import { emailSubscribersAboutPublishedPost } from "@/lib/mailing-list/notify-published-post";
import {
  getScheduleTimezone,
  parseScheduleDatetimeLocal,
} from "@/lib/schedule-clock";

const reorderSchema = z.array(z.string().uuid()).min(1).max(500);

const postSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1).max(500),
  slug: z.string().min(1).max(500),
  excerpt: z.string().min(1),
  categoryId: z.string().uuid(),
  bodyJson: z.string(),
  isFeatured: z.coerce.boolean().optional(),
  coverType: z.enum(["image", "illustration"]).optional(),
  coverTheme: z.string().max(32).optional(),
  featuredMediaId: z.string().uuid().optional().or(z.literal("")),
  ogMediaId: z.string().uuid().optional().or(z.literal("")),
  metaTitle: z.string().max(70).optional(),
  metaDescription: z.string().max(160).optional(),
  scheduledAt: z.string().optional(),
  podcastMediaId: z.string().uuid().optional().or(z.literal("")),
  podcastYoutubeUrl: z.string().max(500).optional().or(z.literal("")),
});

function parseBody(bodyJson: string): unknown {
  return JSON.parse(bodyJson) as unknown;
}

export async function savePostAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = postSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    slug: formData.get("slug"),
    excerpt: formData.get("excerpt"),
    categoryId: formData.get("categoryId"),
    bodyJson: formData.get("bodyJson"),
    isFeatured: formData.get("isFeatured") === "on",
    coverType: formData.get("coverType") || undefined,
    coverTheme: formData.get("coverTheme") || undefined,
    featuredMediaId: formData.get("featuredMediaId") || undefined,
    ogMediaId: formData.get("ogMediaId") || undefined,
    metaTitle: formData.get("metaTitle") || undefined,
    metaDescription: formData.get("metaDescription") || undefined,
    scheduledAt: formData.get("scheduledAt") || undefined,
    podcastMediaId: formData.get("podcastMediaId") || undefined,
    podcastYoutubeUrl: formData.get("podcastYoutubeUrl") || undefined,
  });
  if (!parsed.success) return { error: "Invalid input" };

  const body = parseBody(parsed.data.bodyJson);
  const derived = lexicalJsonToDerived(body);
  const bodyHtml = sanitizePostHtml(derived.bodyHtml);
  const searchText = derived.searchText;
  const readMins = readTimeMinutes(searchText);
  const now = new Date();
  const featuredMediaId =
    parsed.data.featuredMediaId && parsed.data.featuredMediaId.length > 0
      ? parsed.data.featuredMediaId
      : null;
  const ogMediaId =
    parsed.data.ogMediaId && parsed.data.ogMediaId.length > 0
      ? parsed.data.ogMediaId
      : null;
  const podcastMediaId =
    parsed.data.podcastMediaId && parsed.data.podcastMediaId.length > 0
      ? parsed.data.podcastMediaId
      : null;
  const podcastYoutubeUrl =
    parsed.data.podcastYoutubeUrl && parsed.data.podcastYoutubeUrl.trim().length > 0
      ? parsed.data.podcastYoutubeUrl.trim()
      : null;
  const coverFields = {
    coverType: parsed.data.coverType ?? ("image" as const),
    coverTheme: parsed.data.coverTheme ?? null,
    featuredMediaId,
    ogMediaId,
  };
  const scheduledAt = parsed.data.scheduledAt
    ? parseScheduleDatetimeLocal(parsed.data.scheduledAt)
    : null;
  const scheduleFields =
    scheduledAt && !Number.isNaN(scheduledAt.getTime()) && scheduledAt > now
      ? { scheduledAt, status: "scheduled" as const, publishedAt: null }
      : {};

  if (parsed.data.id) {
    const existing = await db.select().from(posts).where(eq(posts.id, parsed.data.id)).limit(1);
    const prev = existing[0];
    if (!prev) return { error: "Not found" };

    const slugTaken = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.slug, parsed.data.slug), ne(posts.id, parsed.data.id)))
      .limit(1);
    if (slugTaken[0]) return { error: "Slug already in use" };

    if (prev.slug !== parsed.data.slug && prev.status === "published") {
      await upsertRedirect(prev.slug, parsed.data.slug);
    }

    await db
      .update(posts)
      .set({
        title: parsed.data.title,
        slug: parsed.data.slug,
        excerpt: parsed.data.excerpt,
        categoryId: parsed.data.categoryId,
        body,
        bodyHtml,
        searchText,
        readTimeMinutes: readMins,
        isFeatured: parsed.data.isFeatured ?? false,
        ...coverFields,
        ...scheduleFields,
        metaTitle: parsed.data.metaTitle ?? null,
        metaDescription: parsed.data.metaDescription ?? null,
        podcastMediaId,
        podcastYoutubeUrl,
        updatedAt: now,
      })
      .where(eq(posts.id, parsed.data.id));
    if (parsed.data.isFeatured) await clearOtherFeatured(parsed.data.id);
    await insertPostRevision(
      parsed.data.id,
      {
        title: parsed.data.title,
        slug: parsed.data.slug,
        excerpt: parsed.data.excerpt,
        body,
        bodyHtml,
      },
      user.id,
    );
    const nowScheduled = scheduleFields.status === "scheduled";
    if (
      prev.status === "published" ||
      prev.status === "scheduled" ||
      prev.isFeatured ||
      nowScheduled
    ) {
      revalidateInsights(prev.slug);
      if (prev.slug !== parsed.data.slug) revalidateInsights(parsed.data.slug);
    }
    revalidatePath("/permission/posts");
    if (parsed.data.isFeatured && featuredMediaId) {
      await ensureFeaturedMediaDimensions(featuredMediaId);
    }
    return { id: parsed.data.id };
  }

  const slugTaken = await db
    .select({ id: posts.id })
    .from(posts)
    .where(eq(posts.slug, parsed.data.slug))
    .limit(1);
  if (slugTaken[0]) return { error: "Slug already in use" };

  const inserted = await db
    .insert(posts)
    .values({
      title: parsed.data.title,
      slug: parsed.data.slug,
      excerpt: parsed.data.excerpt,
      categoryId: parsed.data.categoryId,
      authorId: user.id,
      body,
      bodyHtml,
      searchText,
      readTimeMinutes: readMins,
      isFeatured: parsed.data.isFeatured ?? false,
      ...coverFields,
      metaTitle: parsed.data.metaTitle ?? null,
      metaDescription: parsed.data.metaDescription ?? null,
      podcastMediaId,
      podcastYoutubeUrl,
      status:
        scheduledAt && !Number.isNaN(scheduledAt.getTime()) && scheduledAt > now
          ? "scheduled"
          : "draft",
      ...(scheduledAt && scheduledAt > now ? { scheduledAt } : {}),
    })
    .returning({ id: posts.id });
  const id = inserted[0]!.id;
  if (parsed.data.isFeatured) await clearOtherFeatured(id);
  if (parsed.data.isFeatured && featuredMediaId) {
    await ensureFeaturedMediaDimensions(featuredMediaId);
  }
  revalidatePath("/permission/posts");
  return { id };
}

export async function unpublishPostAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to manage posts." };
  const row = await db.select({ slug: posts.slug }).from(posts).where(eq(posts.id, id)).limit(1);
  await db
    .update(posts)
    .set({
      status: "draft",
      publishedAt: null,
      isFeatured: false,
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));
  revalidateInsights(row[0]?.slug);
  revalidatePath("/permission/posts");
  return { ok: true };
}

/** Clears schedule and returns a post to draft (scheduled, or republish workflow). */
export async function draftPostAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to manage posts." };
  const row = await db.select({ slug: posts.slug }).from(posts).where(eq(posts.id, id)).limit(1);
  await db
    .update(posts)
    .set({
      status: "draft",
      publishedAt: null,
      scheduledAt: null,
      updatedAt: new Date(),
    })
    .where(eq(posts.id, id));
  revalidateInsights(row[0]?.slug);
  revalidatePath("/permission/posts");
  return { ok: true };
}

export type PublishPostResult =
  | { error: string }
  | { ok: true; mode: "published" }
  | { ok: true; mode: "scheduled"; scheduledAt: string };

function parseScheduleInput(value: string | null | undefined): Date | null {
  if (!value?.trim()) return null;
  return parseScheduleDatetimeLocal(value.trim(), getScheduleTimezone());
}

/** Publish now, or queue until `scheduledAt` when in the future (unless `immediate`). */
export async function publishPostAction(
  id: string,
  options?: { immediate?: boolean; scheduledAt?: string | null },
): Promise<PublishPostResult> {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };
  const now = new Date();
  const existing = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  const row = existing[0];
  if (!row?.bodyHtml?.trim()) return { error: "Add content before publishing" };

  const explicitScheduleRaw = options?.scheduledAt?.trim();
  const fromOptions = parseScheduleInput(options?.scheduledAt);
  const scheduledAt =
    fromOptions ?? (row.scheduledAt ? new Date(row.scheduledAt) : null);

  if (!options?.immediate && explicitScheduleRaw) {
    if (!fromOptions) {
      return { error: "Invalid schedule time. Use the date/time picker." };
    }
    if (fromOptions.getTime() <= now.getTime()) {
      return {
        error:
          "That schedule time is already past on the server clock. Pick a later time or use Publish now.",
      };
    }
  }

  const defer =
    !options?.immediate &&
    scheduledAt &&
    scheduledAt.getTime() > now.getTime();

  if (defer) {
    await db
      .update(posts)
      .set({
        status: "scheduled",
        scheduledAt,
        publishedAt: null,
        updatedAt: now,
      })
      .where(eq(posts.id, id));
    revalidateInsights(row.slug);
    revalidatePath("/permission/posts");
    return { ok: true, mode: "scheduled", scheduledAt: scheduledAt.toISOString() };
  }

  const firstPublish = row.status !== "published";
  if (row.isFeatured) await clearOtherFeatured(id);
  await db
    .update(posts)
    .set({
      status: "published",
      publishedAt: now,
      scheduledAt: null,
      updatedAt: now,
    })
    .where(eq(posts.id, id));
  revalidateInsights(row.slug);
  revalidatePath("/permission/posts");
  if (firstPublish) {
    void emailSubscribersAboutPublishedPost(id);
  }
  return { ok: true, mode: "published" };
}

export async function reorderPostsAction(
  orderedIds: string[],
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };
  const parsed = reorderSchema.safeParse(orderedIds);
  if (!parsed.success) return { error: "Invalid order." };
  const res = await persistSortOrder(posts, parsed.data);
  if (res.error) return { error: res.error };
  revalidateInsights();
  revalidatePath("/permission/posts");
  return { ok: true };
}

export async function deletePostAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { error: "Admin only." };
  const row = await db.select({ slug: posts.slug }).from(posts).where(eq(posts.id, id)).limit(1);
  await db.delete(posts).where(eq(posts.id, id));
  revalidateInsights(row[0]?.slug);
  revalidatePath("/permission/posts");
  return { ok: true };
}