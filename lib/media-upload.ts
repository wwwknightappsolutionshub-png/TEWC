const IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const AUDIO_MIME = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/webm",
  "audio/ogg",
]);

export function isAllowedImageMime(mime: string): boolean {
  return IMAGE_MIME.has(mime.toLowerCase());
}

export function isAllowedAudioMime(mime: string): boolean {
  const m = mime.toLowerCase();
  return AUDIO_MIME.has(m) || m.startsWith("audio/");
}

export function safeUploadFilename(original: string): string {
  const base = original.replace(/\\/g, "/").split("/").pop() ?? "upload";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
  return cleaned.slice(0, 120) || "upload";
}