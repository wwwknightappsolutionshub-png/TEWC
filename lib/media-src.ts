/** Map stored `/uploads/...` URLs to the app route that reads from disk (standalone-safe). */
export function mediaSrcFromUrl(url: string, cacheBust?: number): string {
  const m = /^\/uploads\/([^/]+)$/.exec(url.trim());
  if (!m) return url;
  const key = m[1]!;
  const base = `/api/serve-upload/${encodeURIComponent(key)}`;
  return cacheBust ? `${base}?v=${cacheBust}` : base;
}

export async function verifyMediaUrlLoads(url: string): Promise<boolean> {
  const src = mediaSrcFromUrl(url);
  try {
    const res = await fetch(src, { method: "HEAD", cache: "no-store", credentials: "same-origin" });
    return res.ok;
  } catch {
    return false;
  }
}