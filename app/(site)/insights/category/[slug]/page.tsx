import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listPublishedByCategorySlug } from "@/lib/posts";
import { getCategoryBySlug } from "@/lib/categories-admin";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import { getSiteSettings } from "@/lib/settings";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PostCard } from "@/components/PostCard";
import styles from "../../insights-page.module.css";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [category, settings] = await Promise.all([getCategoryBySlug(slug), getSiteSettings()]);
  if (!category) return { title: "Category" };
  const base = resolvePublicSiteOrigin(settings);
  const title = category.metaTitle ?? category.name;
  const description =
    category.metaDescription ??
    `Insights and articles about ${category.name.toLowerCase()} from ${settings.siteName}.`;
  const url = `${base}/insights/category/${category.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
  };
}

export default async function CategoryInsightsPage({ params }: Props) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  let posts: Awaited<ReturnType<typeof listPublishedByCategorySlug>> = [];
  try {
    posts = await listPublishedByCategorySlug(slug);
  } catch {
    /* no db */
  }

  return (
    <div className={styles.page}>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/insights" },
          { label: "Insights", href: "/insights" },
          { label: category.name },
        ]}
      />

      <section className={styles.categoryHero}>
        <div className={styles.heroInner}>
          <div className={styles.heroAccent} aria-hidden />
          <h1 className={styles.heroTitle}>{category.name}</h1>
          <p className={styles.heroLead}>
            {category.metaDescription ??
              `Published insights in the ${category.name} category.`}
          </p>
        </div>
      </section>

      <p className={styles.listingLabel}>
        {posts.length} article{posts.length === 1 ? "" : "s"}
      </p>

      {posts.length === 0 ? (
        <p>
          No published posts in this category yet.{" "}
          <Link href="/insights">Browse all insights</Link>.
        </p>
      ) : (
        <div className={styles.postGrid}>
          {posts.map((p) => (
            <PostCard
              key={p.id}
              slug={p.slug}
              title={p.title}
              excerpt={p.excerpt}
              categoryName={p.categoryName}
              publishedAt={p.publishedAt}
              readTimeMinutes={p.readTimeMinutes}
              coverType={p.coverType}
              coverTheme={p.coverTheme}
              featuredImageUrl={p.featuredImageUrl}
            />
          ))}
        </div>
      )}
    </div>
  );
}