import Link from "next/link";
import styles from "@/components/featured-insight.module.css";

type Props = {
  slug: string;
  title: string;
  excerpt: string;
  categoryName: string;
  coverType: "image" | "illustration";
  coverTheme: string | null;
  featuredImageUrl: string | null;
};

export function FeaturedInsight(p: Props) {
  const useImage = p.coverType === "image" && Boolean(p.featuredImageUrl);

  return (
    <article className={styles.card}>
      <Link href={`/insights/${p.slug}`}>
        <div
          className={styles.media}
          style={{
            backgroundImage: useImage ? `url(${p.featuredImageUrl})` : undefined,
            backgroundColor: useImage ? undefined : (p.coverTheme ?? undefined),
          }}
        />
        <div className={styles.body}>
          <p className={styles.eyebrow}>
            <span className={styles.eyebrowBadge}>Featured</span>
            <span className={styles.category}>{p.categoryName}</span>
          </p>
          <h2 className={styles.title}>{p.title}</h2>
          <p className={styles.excerpt}>{p.excerpt}</p>
          <span className={styles.cta}>Read article</span>
        </div>
      </Link>
    </article>
  );
}