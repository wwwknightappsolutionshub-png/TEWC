import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryById } from "@/lib/categories-admin";
import { listPublishedByCategorySlug } from "@/lib/posts";
import { getSessionUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { PostCard } from "@/components/PostCard";
import styles from "@/app/(site)/insights/insights-page.module.css";
import preview from "../../../cms-preview.module.css";

export const dynamic = "force-dynamic";

export default async function CategoryPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) notFound();
  const { id } = await params;
  const category = await getCategoryById(id);
  if (!category) notFound();

  const settings = await getSiteSettings();
  let posts: Awaited<ReturnType<typeof listPublishedByCategorySlug>> = [];
  if (category.isPublished) {
    posts = await listPublishedByCategorySlug(category.slug);
  }

  return (
    <>
      <header className={preview.previewHeader}>
        <div className={preview.previewHeaderInner}>
          <Link className={preview.previewBrand} href="/insights">
            {settings.siteName}
          </Link>
          <span className={preview.previewBadge}>Category preview</span>
          <Link className={preview.previewBack} href={`/permission/categories/${category.id}`}>
            Back to editor
          </Link>
        </div>
      </header>

      <div className={styles.page}>
        <section className={styles.hero}>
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
          {category.isPublished
            ? `${posts.length} article${posts.length === 1 ? "" : "s"}`
            : "This category is unpublished — it will not appear on /insights until you publish it again."}
        </p>

        {category.isPublished && posts.length > 0 && (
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
    </>
  );
}