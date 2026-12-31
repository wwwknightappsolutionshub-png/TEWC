import type { Metadata } from "next";
import { unstable_cache } from "next/cache";

import { publishDueScheduledPosts } from "@/lib/scheduled";
import { listCategories, listPublishedForSite, getFeaturedPublished } from "@/lib/posts";
import { listPublishedPlugAndPlay } from "@/lib/plug-and-play";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import {
  DEFAULT_OG_SITE_TITLE,
  DEFAULT_SEO_DESCRIPTION,
  resolveOgImageUrl,
} from "@/lib/seo-defaults";
import { getSiteSettings } from "@/lib/settings";
import { InsightsClient, type PostListItem } from "@/components/InsightsClient";
import { InsightsHero } from "@/components/InsightsHero";
import { FeaturedInsight } from "@/components/FeaturedInsight";
import { PlugAndPlaySection } from "@/components/PlugAndPlaySection";
import styles from "./insights-page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const base = resolvePublicSiteOrigin(s);
  const title = s.insightsHeroTitle || DEFAULT_OG_SITE_TITLE;
  const description =
    s.insightsHeroLead || s.seoDefaultMetaDescription || DEFAULT_SEO_DESCRIPTION;
  const ogImage = resolveOgImageUrl(base, s.seoDefaultOgImageUrl);
  return {
    title,
    description,
    alternates: { canonical: `${base}/insights` },
    openGraph: {
      title,
      description,
      url: `${base}/insights`,
      siteName: s.siteName || DEFAULT_OG_SITE_TITLE,
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

const getPosts = unstable_cache(
  async () =>
    (await listPublishedForSite()).map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      categoryName: p.categoryName,
      categorySlug: p.categorySlug,
      publishedAt: p.publishedAt?.toISOString() ?? null,
      readTimeMinutes: p.readTimeMinutes,
      coverType: p.coverType,
      coverTheme: p.coverTheme,
      featuredImageUrl: p.featuredImageUrl,
      searchText: p.searchText,
    })),
  ["insights-posts"],
  { tags: ["posts"] },
);

const getPlugAndPlay = unstable_cache(
  async () => listPublishedPlugAndPlay(),
  ["insights-plug-and-play"],
  { tags: ["plug-and-play"] },
);

export default async function InsightsPage() {
  let posts: Awaited<ReturnType<typeof getPosts>> = [];
  let plugAndPlay: Awaited<ReturnType<typeof getPlugAndPlay>> = [];
  let categories: Awaited<ReturnType<typeof listCategories>> = [];
  let featured: Awaited<ReturnType<typeof getFeaturedPublished>> | null = null;
  let heroTitle = "Money Wisdom Journal";
  let heroLead =
    "Practical guidance for owners, finance teams, and advisers—clear takes on tax, compliance, and growth.";
  let heroImageUrl: string | null = null;
  try {
    await publishDueScheduledPosts();
    const settings = await getSiteSettings();
    heroTitle = settings.insightsHeroTitle;
    heroLead = settings.insightsHeroLead;
    heroImageUrl = settings.insightsHeroImageUrl;
    [posts, plugAndPlay, categories, featured] = await Promise.all([
      getPosts(),
      getPlugAndPlay(),
      listCategories({ publishedOnly: true }),
      getFeaturedPublished(),
    ]);
  } catch {
    /* no database at build */
  }

  const items: PostListItem[] = posts;

  return (
    <>
      <InsightsHero title={heroTitle} lead={heroLead} imageUrl={heroImageUrl} />

      <div className={`${styles.page} ${styles.pageMain}`}>
      {featured && (
        <FeaturedInsight
          slug={featured.slug}
          title={featured.title}
          excerpt={featured.excerpt}
          categoryName={featured.categoryName}
          featuredImageUrl={featured.featuredImageUrl}
        />
      )}

      <PlugAndPlaySection
        items={plugAndPlay.map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          categoryName: p.categoryName,
          coverType: p.coverType,
          coverTheme: p.coverTheme,
          featuredImageUrl: p.featuredImageUrl,
          podcastAudioUrl: p.podcastAudioUrl,
          podcastYoutubeUrl: p.podcastYoutubeUrl,
        }))}
      />
      </div>

      <InsightsClient
        posts={items}
        categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
      />
    </>
  );
}