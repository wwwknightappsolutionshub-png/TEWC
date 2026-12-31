import Link from "next/link";
import styles from "@/components/featured-insight.module.css";

type Props = {
  slug: string;
  title: string;
  excerpt: string;
  categoryName: string;
  featuredImageUrl: string | null;
};

export function FeaturedInsight(p: Props) {
  return (
    <article className={styles.card}>
      <Link href={`/insights/${p.slug}`}>
        <div
          className={styles.media}
          style={
            p.featuredImageUrl
              ? { backgroundImage: `url(${p.featuredImageUrl})` }
              : undefined
          }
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