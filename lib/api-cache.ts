/** CDN-friendly cache for public read APIs (ISR/tag revalidation still applies on publish). */
export const PUBLIC_READ_CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=300";

export function withPublicCache(init?: ResponseInit): ResponseInit {
  return {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      "Cache-Control": PUBLIC_READ_CACHE_CONTROL,
    },
  };
}