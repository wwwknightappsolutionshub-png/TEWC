import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import { getSiteSettings } from "@/lib/settings";

/** Push notifications may only deep-link to this site (path or same-origin URL). */
export async function normalizePushDeepLink(raw: string): Promise<string | { error: string }> {
  const trimmed = raw.trim() || "/insights";
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//")) return { error: "Invalid url" };
    if (!trimmed.startsWith("/insights") && trimmed !== "/privacy" && trimmed !== "/") {
      return { error: "URL must be a path on this site (e.g. /insights or /insights/slug)" };
    }
    return trimmed.slice(0, 500);
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { error: "Invalid url" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { error: "Invalid url" };
  }

  const settings = await getSiteSettings();
  const origin = resolvePublicSiteOrigin(settings);
  if (parsed.origin !== origin) {
    return { error: "URL must stay on this site" };
  }
  const path = `${parsed.pathname}${parsed.search}`.slice(0, 500);
  if (!path.startsWith("/insights") && path !== "/privacy" && path !== "/") {
    return { error: "URL must point to insights or home" };
  }
  return path || "/insights";
}