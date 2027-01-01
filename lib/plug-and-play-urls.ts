import {
  parseSafeMediaUrl,
  parseSafeYoutubeUrl,
} from "@/lib/security/safe-external-url";

export function sanitizePlugPlayAudioUrl(raw: string): string | null {
  return parseSafeMediaUrl(raw);
}

export function sanitizePlugPlayThumbnailUrl(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  return parseSafeMediaUrl(raw);
}

export function sanitizePlugPlayYoutubeUrl(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  return parseSafeYoutubeUrl(raw);
}