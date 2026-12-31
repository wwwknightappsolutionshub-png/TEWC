"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PostCard } from "@/components/PostCard";
import pageStyles from "@/app/(site)/insights/insights-page.module.css";
import styles from "@/components/insights-filters.module.css";

export type PostListItem = {
  slug: string;
  title: string;
  excerpt: string;
  categoryName: string;
  categorySlug: string;
  publishedAt: string | null;
  readTimeMinutes: number | null;
  coverType: "image" | "illustration";
  coverTheme: string | null;
  featuredImageUrl: string | null;
  searchText: string | null;
};

function SearchIcon() {
  return (
    <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function InsightsClient({
  posts,
  categories,
}: {
  posts: PostListItem[];
  categories: { name: string; slug: string }[];
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return posts.filter((p) => {
      if (category && p.categorySlug !== category) return false;
      if (!needle) return true;
      const blob = `${p.title} ${p.excerpt} ${p.searchText ?? ""}`.toLowerCase();
      return blob.includes(needle);
    });
  }, [posts, q, category]);

  const hasFilters = q.trim().length > 0 || category.length > 0;

  return (
    <>
      <section className={pageStyles.articlesFiltersBand} aria-labelledby="all-articles-label">
        <div className={pageStyles.articlesFiltersInner}>
          <p className={pageStyles.listingLabel} id="all-articles-label">
            All articles
          </p>
          <div className={styles.bar} role="search">
            <p className={styles.categoriesLabel} id="insights-categories-label">
              Browse by topic
            </p>
            <div className={styles.toolbarRow}>
              <div className={styles.searchWrap}>
                <label className={styles.srOnly} htmlFor="insights-search">
                  Search articles
                </label>
                <SearchIcon />
                <input
                  id="insights-search"
                  className={styles.searchInput}
                  placeholder="Search topics…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  type="search"
                  autoComplete="off"
                />
                {q.length > 0 && (
                  <button
                    className={styles.clearBtn}
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQ("")}
                  >
                    ×
                  </button>
                )}
              </div>
              <div
                className={styles.chips}
                role="group"
                aria-labelledby="insights-categories-label"
              >
                <button
                  type="button"
                  className={category === "" ? styles.chipActive : styles.chip}
                  aria-pressed={category === ""}
                  onClick={() => setCategory("")}
                >
                  All topics
                </button>
                {categories.map((c) => (
                  <Link
                    key={c.slug}
                    className={styles.chip}
                    href={`/insights/category/${c.slug}`}
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>

            <p className={styles.meta}>
          Showing <strong>{filtered.length}</strong>
          {filtered.length === 1 ? " article" : " articles"}
          {hasFilters ? " matching your filters" : ""}
            </p>
          </div>
        </div>
      </section>

      <div className={`${pageStyles.page} ${styles.gridSection}`}>
      <div className={styles.grid}>
        {filtered.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>No articles found</p>
            <p style={{ margin: 0 }}>
              Try another topic or clear your search to see everything we publish.
            </p>
            {hasFilters && (
              <button
                type="button"
                className={`${styles.chip} ${styles.emptyReset}`}
                onClick={() => {
                  setQ("");
                  setCategory("");
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          filtered.map((p) => (
            <PostCard
              key={p.slug}
              slug={p.slug}
              title={p.title}
              excerpt={p.excerpt}
              categoryName={p.categoryName}
              publishedAt={p.publishedAt ? new Date(p.publishedAt) : null}
              readTimeMinutes={p.readTimeMinutes}
              coverType={p.coverType}
              coverTheme={p.coverTheme}
              featuredImageUrl={p.featuredImageUrl}
            />
          ))
        )}
      </div>
      </div>
    </>
  );
}