import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getPublishedBySlug, listPublishedForSite, listRelatedPublished } from "@/lib/posts";
import { listApprovedCommentsForPost } from "@/lib/comments";
import { getSessionUser } from "@/lib/auth";
import { getRedirectTarget } from "@/lib/redirects";
import { ArticleBody } from "@/components/ArticleBody";
import { RelatedInsightsSection } from "@/components/RelatedInsightsSection";
import { ArticlePodcast } from "@/components/ArticlePodcast";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PostCardEngagement } from "@/components/PostCardEngagement";
import { InsightCommentsSection } from "@/components/InsightCommentsSection";
import article from "@/app/(site)/article-layout.module.css";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import { getSiteSettings } from "@/lib/settings";
import { formatInsightDate } from "@/lib/format-insight-date";

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    const posts = await listPublishedForSite();
    return posts.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [post, site] = await Promise.all([getPublishedBySlug(slug), getSiteSettings()]);
  if (!post) return {};
  const title = post.metaTitle ?? post.title;
  const description = post.metaDescription ?? post.excerpt ?? site.seoDefaultMetaDescription;
  const base = resolvePublicSiteOrigin(site);
  const ogImage = post.ogImageUrl ? `${base}${post.ogImageUrl}` : undefined;
  const canonical = `${base}/insights/${slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: "article",
      url: canonical,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function InsightPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let post = await getPublishedBySlug(slug);
  if (!post) {
    const target = await getRedirectTarget(slug);
    if (target) permanentRedirect(`/insights/${target}`);
    notFound();
  }
  const [related, thread, staffUser] = await Promise.all([
    listRelatedPublished(post.categoryId, post.slug),
    listApprovedCommentsForPost(post.id),
    getSessionUser(),
  ]);

  return (
    <>
    <article className={article.articlePage}>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/insights" },
          { label: "Insights", href: "/insights" },
          { label: post.title },
        ]}
      />
      <p className={article.categoryLabel}>{post.categoryName}</p>
      <h1 className={article.articleTitle}>{post.title}</h1>
      <p className={article.articleMeta}>
        {formatInsightDate(post.publishedAt)}
        {post.readTimeMinutes ? ` · ${post.readTimeMinutes} min read` : ""}
      </p>
      <ArticlePodcast
        title={post.title}
        podcastAudioUrl={post.podcastAudioUrl}
        podcastYoutubeUrl={post.podcastYoutubeUrl}
      />
      <ArticleBody html={post.bodyHtml ?? "<p></p>"} />
      <PostCardEngagement slug={post.slug} title={post.title} variant="inline" />
      <InsightCommentsSection
        postId={post.id}
        thread={thread}
        staffUser={staffUser ? { email: staffUser.email } : null}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            description: post.excerpt,
            datePublished: post.publishedAt?.toISOString(),
          }),
        }}
      />
    </article>
    <RelatedInsightsSection
      items={related.map((r) => ({
        slug: r.slug,
        title: r.title,
        excerpt: r.excerpt,
        categoryName: r.categoryName,
        publishedAt: r.publishedAt?.toISOString() ?? null,
        readTimeMinutes: r.readTimeMinutes,
        coverType: r.coverType,
        coverTheme: r.coverTheme,
        featuredImageUrl: r.featuredImageUrl,
      }))}
    />
    </>
  );
}