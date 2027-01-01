/** Avoid stale JSON when CMS content changes; nginx must proxy to the live Node process. */
export const PUBLIC_READ_CACHE_CONTROL = "private, no-cache, must-revalidate";

export function withPublicCache(init?: ResponseInit): ResponseInit {
  return {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      "Cache-Control": PUBLIC_READ_CACHE_CONTROL,
    },
  };
}