"use client";

import Link from "next/link";
import { useCallback, useRef } from "react";
import styles from "@/components/related-insights.module.css";
import { formatInsightDate } from "@/lib/format-insight-date";

export type RelatedInsightItem = {
  slug: string;
  title: string;
  excerpt: string;
  categoryName: string;
  publishedAt: string | null;
  readTimeMinutes: number | null;
  coverType: "image" | "illustration";
  coverTheme: string | null;
  featuredImageUrl: string | null;
};

export function RelatedInsightsSection({ items }: { items: RelatedInsightItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = useCallback((dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = el.clientWidth * 0.85;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }, []);

  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="related-insights-heading">
      <div className={styles.inner}>
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Continue reading</p>
            <h2 id="related-insights-heading" className={styles.title}>
              Related insights
            </h2>
            <p className={styles.lead}>More from this topic—curated for finance and business leaders.</p>
          </div>
          {items.length > 4 && (
            <div className={styles.nav}>
              <button type="button" className={styles.navBtn} onClick={() => scroll(-1)} aria-label="Previous">
                ‹
              </button>
              <button type="button" className={styles.navBtn} onClick={() => scroll(1)} aria-label="Next">
                ›
              </button>
            </div>
          )}
        </div>

        <div className={styles.track} ref={trackRef}>
          {items.map((item) => {
            const useImage = item.coverType === "image" && item.featuredImageUrl;
            const date = formatInsightDate(item.publishedAt);
            return (
              <article key={item.slug} className={styles.card}>
                <Link className={styles.link} href={`/insights/${item.slug}`}>
                  <div
                    className={styles.cover}
                    style={{
                      backgroundImage: useImage ? `url(${item.featuredImageUrl})` : undefined,
                      backgroundColor: useImage ? undefined : (item.coverTheme ?? "#064722"),
                    }}
                  />
                  <div className={styles.body}>
                    <span className={styles.category}>{item.categoryName}</span>
                    <h3 className={styles.cardTitle}>{item.title}</h3>
                    <p className={styles.excerpt}>{item.excerpt}</p>
                    <p className={styles.meta}>
                      {date}
                      {item.readTimeMinutes ? ` · ${item.readTimeMinutes} min read` : ""}
                    </p>
                    <span className={styles.readMore}>Read article →</span>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}