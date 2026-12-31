import Link from "next/link";
import { PostCardEngagement } from "@/components/PostCardEngagement";
import styles from "@/components/post-card.module.css";
import { formatInsightDate } from "@/lib/format-insight-date";

type Props = {
  slug: string;
  title: string;
  excerpt: string;
  categoryName: string;
  publishedAt: Date | null;
  readTimeMinutes: number | null;
  coverType: "image" | "illustration";
  coverTheme: string | null;
  featuredImageUrl: string | null;
};

export function PostCard(p: Props) {
  const date = formatInsightDate(p.publishedAt);
  const useImage = p.coverType === "image" && p.featuredImageUrl;

  return (
    <article className={styles.card}>
      <Link className={styles.link} href={`/insights/${p.slug}`}>
        <div
          className={styles.cover}
          style={{
            backgroundImage: useImage ? `url(${p.featuredImageUrl})` : undefined,
            backgroundColor: useImage ? undefined : (p.coverTheme ?? undefined),
          }}
        />
        <div className={styles.body}>
          <span className={styles.category}>{p.categoryName}</span>
          <h3 className={styles.title}>{p.title}</h3>
          <p className={styles.excerpt}>{p.excerpt}</p>
          <p className={styles.meta}>
            {date}
            {p.readTimeMinutes ? ` · ${p.readTimeMinutes} min read` : ""}
          </p>
        </div>
      </Link>
      <PostCardEngagement slug={p.slug} title={p.title} />
    </article>
  );
}