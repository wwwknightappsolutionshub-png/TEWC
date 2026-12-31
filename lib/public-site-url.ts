import type { SiteSettingsView } from "@/lib/settings";

/** Public canonical origin for metadata, OG URLs, and sitemaps. */
export function resolvePublicSiteOrigin(settings: Pick<SiteSettingsView, "seoCanonicalBaseUrl">): string {
  const fromDb = settings.seoCanonicalBaseUrl?.trim();
  if (fromDb) {
    try {
      const u = new URL(fromDb);
      if (u.protocol === "http:" || u.protocol === "https:") {
        return u.origin;
      }
    } catch {
      /* fall through */
    }
  }
  const fromEnv = process.env.SITE_URL?.trim();
  if (fromEnv) {
    try {
      return new URL(fromEnv).origin;
    } catch {
      /* fall through */
    }
  }
  return "http://localhost:3000";
}