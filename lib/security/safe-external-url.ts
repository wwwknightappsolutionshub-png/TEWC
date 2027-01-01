function isLocalDevHttp(hostname: string): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return hostname === "localhost" || hostname === "127.0.0.1";
}

/** HTTPS URLs for user-supplied links (block javascript:, data:, credentials). */
export function parseSafeExternalHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.username || parsed.password) return null;
  if (parsed.protocol === "https:") return parsed.toString().slice(0, 2000);
  if (parsed.protocol === "http:" && isLocalDevHttp(parsed.hostname)) {
    return parsed.toString().slice(0, 2000);
  }
  return null;
}

/** Same-site upload paths or safe absolute URLs (featured / podcast art). */
export function parseSafeMediaUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/uploads/") && !trimmed.includes("..") && !trimmed.includes("\\")) {
    return trimmed.slice(0, 2000);
  }
  return parseSafeExternalHttpUrl(trimmed);
}

export function parseSafeYoutubeUrl(raw: string): string | null {
  const absolute = parseSafeExternalHttpUrl(raw);
  if (!absolute) return null;
  const host = new URL(absolute).hostname.toLowerCase().replace(/^www\./, "");
  const ok =
    host === "youtube.com" ||
    host === "youtu.be" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com";
  return ok ? absolute.slice(0, 500) : null;
}