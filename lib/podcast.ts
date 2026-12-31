/** Parse common YouTube URL shapes into a video id. */
export function parseYoutubeVideoId(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  try {
    const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && id.length <= 20 ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const embedIdx = parts.indexOf("embed");
      if (embedIdx >= 0 && parts[embedIdx + 1]) return parts[embedIdx + 1]!;
      const shortsIdx = parts.indexOf("shorts");
      if (shortsIdx >= 0 && parts[shortsIdx + 1]) return parts[shortsIdx + 1]!;
    }
  } catch {
    return null;
  }
  return null;
}

export type PodcastPlayback =
  | { kind: "audio"; url: string }
  | { kind: "youtube"; videoId: string; embedUrl: string };

export function resolvePodcastPlayback(input: {
  podcastAudioUrl: string | null;
  podcastYoutubeUrl: string | null;
}): PodcastPlayback | null {
  if (input.podcastAudioUrl) {
    return { kind: "audio", url: input.podcastAudioUrl };
  }
  const id = input.podcastYoutubeUrl ? parseYoutubeVideoId(input.podcastYoutubeUrl) : null;
  if (id) {
    return {
      kind: "youtube",
      videoId: id,
      embedUrl: `https://www.youtube.com/embed/${id}`,
    };
  }
  return null;
}

export function hasPodcast(input: {
  podcastAudioUrl: string | null;
  podcastYoutubeUrl: string | null;
}): boolean {
  return resolvePodcastPlayback(input) !== null;
}