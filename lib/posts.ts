import { and, asc, desc, eq, isNotNull, lte, ne, not, or, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { categories, media, posts, users } from "@/drizzle/schema";

const LIST_CAP = 200;

/** Public site: published posts whose go-live time has passed (scheduled queue uses `status = scheduled`). */
export function publishedLiveOnSite(now: Date = new Date()): SQL {
  return and(
    eq(posts.status, "published"),
    isNotNull(posts.publishedAt),
    lte(posts.publishedAt, now),
  )!;
}

export async function listPublishedForSite() {
  return db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      coverType: posts.coverType,
      coverTheme: posts.coverTheme,
      publishedAt: posts.publishedAt,
      readTimeMinutes: posts.readTimeMinutes,
      isFeatured: posts.isFeatured,
      categoryName: categories.name,
      categorySlug: categories.slug,
      featuredImageUrl: media.url,
      featuredImageAlt: media.alt,
      searchText: posts.searchText,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(and(publishedLiveOnSite(), eq(posts.isFeatured, false)))
    .orderBy(asc(posts.sortOrder), desc(posts.publishedAt))
    .limit(LIST_CAP);
}

export async function listPublishedPodcasts() {
  const podcastMedia = alias(media, "podcast_media");
  const cardMedia = alias(media, "card_media");
  return db
    .select({
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      coverType: posts.coverType,
      coverTheme: posts.coverTheme,
      featuredImageUrl: cardMedia.url,
      podcastAudioUrl: podcastMedia.url,
      podcastYoutubeUrl: posts.podcastYoutubeUrl,
      categoryName: categories.name,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(cardMedia, eq(posts.featuredMediaId, cardMedia.id))
    .leftJoin(podcastMedia, eq(posts.podcastMediaId, podcastMedia.id))
    .where(
      and(
        publishedLiveOnSite(),
        or(isNotNull(posts.podcastMediaId), isNotNull(posts.podcastYoutubeUrl)),
      ),
    )
    .orderBy(desc(posts.publishedAt))
    .limit(24);
}

export async function getFeaturedPublished() {
  const rows = await db
    .select({
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      coverType: posts.coverType,
      coverTheme: posts.coverTheme,
      publishedAt: posts.publishedAt,
      readTimeMinutes: posts.readTimeMinutes,
      categoryName: categories.name,
      categorySlug: categories.slug,
      featuredImageUrl: media.url,
      featuredImageAlt: media.alt,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(and(publishedLiveOnSite(), eq(posts.isFeatured, true)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPublishedBySlug(slug: string) {
  const ogMedia = alias(media, "og_media");
  const cardMedia = alias(media, "card_media");
  const podcastMedia = alias(media, "podcast_media");
  const rows = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      bodyHtml: posts.bodyHtml,
      publishedAt: posts.publishedAt,
      readTimeMinutes: posts.readTimeMinutes,
      metaTitle: posts.metaTitle,
      metaDescription: posts.metaDescription,
      categoryName: categories.name,
      categorySlug: categories.slug,
      categoryId: posts.categoryId,
      authorName: users.email,
      ogImageUrl: sql<string | null>`COALESCE(${ogMedia.url}, ${cardMedia.url})`,
      podcastAudioUrl: podcastMedia.url,
      podcastYoutubeUrl: posts.podcastYoutubeUrl,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .innerJoin(users, eq(posts.authorId, users.id))
    .leftJoin(ogMedia, eq(posts.ogMediaId, ogMedia.id))
    .leftJoin(cardMedia, eq(posts.featuredMediaId, cardMedia.id))
    .leftJoin(podcastMedia, eq(posts.podcastMediaId, podcastMedia.id))
    .where(and(eq(posts.slug, slug), publishedLiveOnSite()))
    .limit(1);
  return rows[0] ?? null;
}

export async function listRelatedPublished(categoryId: string, excludeSlug: string, limit = 12) {
  return db
    .select({
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      coverType: posts.coverType,
      coverTheme: posts.coverTheme,
      publishedAt: posts.publishedAt,
      readTimeMinutes: posts.readTimeMinutes,
      categoryName: categories.name,
      featuredImageUrl: media.url,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(
      and(
        eq(posts.categoryId, categoryId),
        publishedLiveOnSite(),
        not(eq(posts.slug, excludeSlug)),
      ),
    )
    .orderBy(asc(posts.sortOrder), desc(posts.publishedAt))
    .limit(limit);
}

export async function getPostByIdForEditor(id: string) {
  const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function listCategories(options?: { publishedOnly?: boolean }) {
  if (options?.publishedOnly) {
    return db
      .select()
      .from(categories)
      .where(eq(categories.isPublished, true))
      .orderBy(asc(categories.sortOrder));
  }
  return db.select().from(categories).orderBy(asc(categories.sortOrder));
}

export async function listPublishedByCategorySlug(categorySlug: string) {
  return db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      coverType: posts.coverType,
      coverTheme: posts.coverTheme,
      publishedAt: posts.publishedAt,
      readTimeMinutes: posts.readTimeMinutes,
      categoryName: categories.name,
      categorySlug: categories.slug,
      featuredImageUrl: media.url,
      searchText: posts.searchText,
    })
    .from(posts)
    .innerJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(
      and(
        eq(categories.slug, categorySlug),
        eq(categories.isPublished, true),
        publishedLiveOnSite(),
      ),
    )
    .orderBy(asc(posts.sortOrder), desc(posts.publishedAt))
    .limit(LIST_CAP);
}

export async function clearOtherFeatured(postId: string) {
  await db
    .update(posts)
    .set({ isFeatured: false })
    .where(and(eq(posts.isFeatured, true), ne(posts.id, postId)));
}