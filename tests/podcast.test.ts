import { describe, expect, it } from "vitest";
import { parseYoutubeVideoId, resolvePodcastPlayback } from "@/lib/podcast";

describe("podcast helpers", () => {
  it("parses youtube urls", () => {
    expect(parseYoutubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYoutubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("prefers uploaded audio over youtube", () => {
    const p = resolvePodcastPlayback({
      podcastAudioUrl: "/uploads/a.mp3",
      podcastYoutubeUrl: "https://youtu.be/abc",
    });
    expect(p?.kind).toBe("audio");
  });
});