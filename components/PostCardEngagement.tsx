"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import styles from "@/components/post-card-engagement.module.css";

function likeKey(slug: string) {
  return `tewc-insight-like-${slug}`;
}

export function PostCardEngagement({
  slug,
  title,
  variant = "card",
}: {
  slug: string;
  title: string;
  variant?: "card" | "inline";
}) {
  const [liked, setLiked] = useState(false);
  const [shareLabel, setShareLabel] = useState<string | null>(null);

  useEffect(() => {
    try {
      setLiked(localStorage.getItem(likeKey(slug)) === "1");
    } catch {
      /* private mode */
    }
  }, [slug]);

  const toggleLike = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const next = !liked;
      setLiked(next);
      try {
        if (next) localStorage.setItem(likeKey(slug), "1");
        else localStorage.removeItem(likeKey(slug));
      } catch {
        /* ignore */
      }
    },
    [liked, slug],
  );

  const onShare = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const url =
        typeof window !== "undefined"
          ? `${window.location.origin}/insights/${slug}`
          : `/insights/${slug}`;
      try {
        if (typeof navigator !== "undefined" && navigator.share) {
          await navigator.share({ title, url });
          return;
        }
        await navigator.clipboard.writeText(url);
        setShareLabel("Copied");
        window.setTimeout(() => setShareLabel(null), 2000);
      } catch {
        setShareLabel("Link ready");
        window.setTimeout(() => setShareLabel(null), 2000);
      }
    },
    [slug, title],
  );

  return (
    <div
      className={variant === "inline" ? `${styles.bar} ${styles.barInline}` : styles.bar}
      role="group"
      aria-label="Post actions"
    >
      <button
        type="button"
        className={liked ? `${styles.btn} ${styles.btnActive}` : styles.btn}
        onClick={toggleLike}
        aria-pressed={liked}
        title={liked ? "Unlike" : "Like"}
      >
        <IconHeart filled={liked} />
        <span className={styles.label}>Like</span>
      </button>
      <button type="button" className={styles.btn} onClick={onShare} title="Share">
        <IconShare />
        <span className={styles.label}>{shareLabel ?? "Share"}</span>
      </button>
      <Link
        className={styles.btn}
        href={`/insights/${slug}#comments`}
        title="Comment"
        onClick={(e) => e.stopPropagation()}
      >
        <IconComment />
        <span className={styles.label}>Comment</span>
      </Link>
    </div>
  );
}

function IconHeart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  );
}

function IconShare() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconComment() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 8.4 8.4 0 0 1-9-8.5 8.4 8.4 0 0 1 9-8.5 8.4 8.4 0 0 1 9 8.5Z" />
      <path d="M8 14h.01M12 14h.01M16 14h.01" strokeLinecap="round" />
    </svg>
  );
}