import { resolvePodcastPlayback } from "@/lib/podcast";
import styles from "@/components/article-podcast.module.css";

export function ArticlePodcast({
  title,
  podcastAudioUrl,
  podcastYoutubeUrl,
}: {
  title: string;
  podcastAudioUrl: string | null;
  podcastYoutubeUrl: string | null;
}) {
  const playback = resolvePodcastPlayback({ podcastAudioUrl, podcastYoutubeUrl });
  if (!playback) return null;

  return (
    <section className={styles.block} aria-label="Podcast version">
      <p className={styles.label}>Listen</p>
      {playback.kind === "audio" ? (
        <audio className={styles.audio} controls src={playback.url} title={title} />
      ) : (
        <iframe
          className={styles.yt}
          src={playback.embedUrl}
          title={`${title} (YouTube)`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
    </section>
  );
}