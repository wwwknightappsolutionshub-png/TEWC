import type { Metadata } from "next";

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

/** CMS updates must show immediately; avoid baking this page at build time. */
export const dynamic = "force-dynamic";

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

export default async function InsightsPage() {
  await publishDueScheduledPosts();
  const settings = await getSiteSettings();
  const heroTitle = settings.insightsHeroTitle;
  const heroLead = settings.insightsHeroLead;
  const heroImageUrl = settings.insightsHeroImageUrl;

  const [published, plugAndPlay, categories, featured] = await Promise.all([
    listPublishedForSite(),
    listPublishedPlugAndPlay(),
    listCategories({ publishedOnly: true }),
    getFeaturedPublished(),
  ]);

  const posts = published.map((p) => ({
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
  }));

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
          coverType={featured.coverType}
          coverTheme={featured.coverTheme}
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