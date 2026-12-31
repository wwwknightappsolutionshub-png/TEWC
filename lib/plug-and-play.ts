import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { plugPlayItems, posts } from "@/drizzle/schema";

export type PlugPlayPublicItem = {
  id: string;
  slug: string | null;
  title: string;
  categoryName: string;
  coverType: "image" | "illustration";
  coverTheme: string | null;
  featuredImageUrl: string | null;
  podcastAudioUrl: string;
  podcastYoutubeUrl: string | null;
};

export async function listPublishedPlugAndPlay(): Promise<PlugPlayPublicItem[]> {
  const rows = await db
    .select({
      id: plugPlayItems.id,
      title: plugPlayItems.title,
      subtitle: plugPlayItems.subtitle,
      audioUrl: plugPlayItems.audioUrl,
      youtubeUrl: plugPlayItems.youtubeUrl,
      thumbnailUrl: plugPlayItems.thumbnailUrl,
      coverTheme: plugPlayItems.coverTheme,
      postSlug: posts.slug,
    })
    .from(plugPlayItems)
    .leftJoin(posts, eq(plugPlayItems.postId, posts.id))
    .where(eq(plugPlayItems.isPublished, true))
    .orderBy(asc(plugPlayItems.sortOrder), desc(plugPlayItems.createdAt));

  return rows.map((r) => ({
    id: r.id,
    slug: r.postSlug,
    title: r.title,
    categoryName: r.subtitle ?? "Podcast",
    coverType: r.thumbnailUrl ? ("image" as const) : ("illustration" as const),
    coverTheme: r.coverTheme,
    featuredImageUrl: r.thumbnailUrl,
    podcastAudioUrl: r.audioUrl,
    podcastYoutubeUrl: r.youtubeUrl,
  }));
}

export type PlugPlayAdminRow = {
  id: string;
  title: string;
  subtitle: string | null;
  audioUrl: string;
  youtubeUrl: string | null;
  thumbnailUrl: string | null;
  coverTheme: string | null;
  postId: string | null;
  postTitle: string | null;
  postSlug: string | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export async function listPlugAndPlayForAdmin(): Promise<PlugPlayAdminRow[]> {
  const rows = await db
    .select({
      id: plugPlayItems.id,
      title: plugPlayItems.title,
      subtitle: plugPlayItems.subtitle,
      audioUrl: plugPlayItems.audioUrl,
      youtubeUrl: plugPlayItems.youtubeUrl,
      thumbnailUrl: plugPlayItems.thumbnailUrl,
      coverTheme: plugPlayItems.coverTheme,
      postId: plugPlayItems.postId,
      postTitle: posts.title,
      postSlug: posts.slug,
      sortOrder: plugPlayItems.sortOrder,
      isPublished: plugPlayItems.isPublished,
      createdAt: plugPlayItems.createdAt,
      updatedAt: plugPlayItems.updatedAt,
    })
    .from(plugPlayItems)
    .leftJoin(posts, eq(plugPlayItems.postId, posts.id))
    .orderBy(asc(plugPlayItems.sortOrder), desc(plugPlayItems.createdAt));
  return rows;
}

export async function getPlugAndPlayById(id: string) {
  const rows = await db.select().from(plugPlayItems).where(eq(plugPlayItems.id, id)).limit(1);
  return rows[0] ?? null;
}