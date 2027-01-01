import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { media, posts } from "@/drizzle/schema";
import { notifySubscribersNewPost } from "@/lib/mailing-list/service";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import { getSiteSettings } from "@/lib/settings";

/** Fire-and-forget subscriber emails when a post is newly published. */
export async function emailSubscribersAboutPublishedPost(postId: string): Promise<void> {
  const rows = await db
    .select({
      title: posts.title,
      excerpt: posts.excerpt,
      slug: posts.slug,
      featuredImageUrl: media.url,
    })
    .from(posts)
    .leftJoin(media, eq(posts.featuredMediaId, media.id))
    .where(eq(posts.id, postId))
    .limit(1);
  const post = rows[0];
  if (!post) return;

  const settings = await getSiteSettings();
  const origin = resolvePublicSiteOrigin(settings);
  await notifySubscribersNewPost({
    title: post.title,
    excerpt: post.excerpt,
    slug: post.slug,
    heroImageUrl: post.featuredImageUrl,
    siteOrigin: origin,
    siteName: settings.siteName,
  });
}