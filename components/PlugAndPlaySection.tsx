"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { resolvePodcastPlayback, type PodcastPlayback } from "@/lib/podcast";
import styles from "@/components/plug-and-play.module.css";

export type PlugAndPlayItem = {
  id: string;
  slug: string | null;
  title: string;
  categoryName: string;
  coverType: "image" | "illustration";
  coverTheme: string | null;
  featuredImageUrl: string | null;
  podcastAudioUrl: string | null;
  podcastYoutubeUrl: string | null;
};

type ActivePlayback = { title: string; playback: PodcastPlayback };

function PlugAndPlayDialog({
  active,
  onClose,
}: {
  active: ActivePlayback | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (active) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [active]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const handleClose = () => onClose();
    el.addEventListener("close", handleClose);
    return () => el.removeEventListener("close", handleClose);
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={active ? `Listen: ${active.title}` : undefined}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      {active ? (
        <div
          className={styles.dialogInner}
          onClick={(e) => e.stopPropagation()}
          role="document"
        >
          <header className={styles.dialogHead}>
            <strong>{active.title}</strong>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
              ×
            </button>
          </header>
          {active.playback.kind === "audio" ? (
            <audio className={styles.audio} controls autoPlay src={active.playback.url} />
          ) : (
            <iframe
              className={styles.yt}
              src={`${active.playback.embedUrl}?autoplay=1`}
              title={active.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      ) : null}
    </dialog>,
    document.body,
  );
}

export function PlugAndPlaySection({ items }: { items: PlugAndPlayItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<ActivePlayback | null>(null);

  const closeDialog = useCallback(() => setActive(null), []);

  const scroll = useCallback((dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = el.clientWidth * 0.85;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }, []);

  const openItem = useCallback((title: string, item: PlugAndPlayItem) => {
    const playback = resolvePodcastPlayback({
      podcastAudioUrl: item.podcastAudioUrl,
      podcastYoutubeUrl: item.podcastYoutubeUrl,
    });
    if (!playback) return;
    setActive({ title, playback });
  }, []);

  if (items.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="plug-and-play-heading">
      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Podcast</p>
          <h2 id="plug-and-play-heading" className={styles.title}>
            Plug &amp; Play
          </h2>
          <p className={styles.lead}>Listen to the audio version of our latest insights.</p>
        </div>
        <div className={styles.nav}>
          <button type="button" className={styles.navBtn} onClick={() => scroll(-1)} aria-label="Previous">
            ‹
          </button>
          <button type="button" className={styles.navBtn} onClick={() => scroll(1)} aria-label="Next">
            ›
          </button>
        </div>
      </div>

      <div className={styles.trackWrap}>
        <div className={styles.track} ref={trackRef}>
          {items.map((item) => {
            const playback = resolvePodcastPlayback({
              podcastAudioUrl: item.podcastAudioUrl,
              podcastYoutubeUrl: item.podcastYoutubeUrl,
            });
            const useImage = item.coverType === "image" && item.featuredImageUrl;
            return (
              <button
                key={item.id}
                type="button"
                className={styles.slide}
                disabled={!playback}
                aria-haspopup="dialog"
                aria-disabled={!playback}
                onClick={() => openItem(item.title, item)}
              >
                <div
                  className={styles.thumb}
                  style={{
                    backgroundImage: useImage ? `url(${item.featuredImageUrl})` : undefined,
                    backgroundColor: useImage ? undefined : (item.coverTheme ?? "#064722"),
                  }}
                >
                  <span className={styles.playBadge} aria-hidden>
                    ▶
                  </span>
                </div>
                <p className={styles.slideCategory}>{item.categoryName}</p>
                <p className={styles.slideTitle}>{item.title}</p>
              </button>
            );
          })}
        </div>
      </div>

      <PlugAndPlayDialog active={active} onClose={closeDialog} />
    </section>
  );
}