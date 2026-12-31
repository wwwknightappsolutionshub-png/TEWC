import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/settings";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSiteSettings();
  const startUrl = "/insights";

  if (!s.pwaEnabled) {
    return {
      name: s.siteName,
      short_name: s.siteName.slice(0, 32),
      start_url: startUrl,
      display: "browser",
    };
  }

  const shortName = (s.pwaShortName ?? s.siteName).slice(0, 32);
  const description =
    s.pwaDescription ?? s.seoDefaultMetaDescription ?? "Accounting and tax insights.";

  return {
    name: s.siteName,
    short_name: shortName,
    description,
    start_url: startUrl,
    scope: "/",
    display: "standalone",
    background_color: "#f5f6f4",
    theme_color: "#064722",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/pwa/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/pwa/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}