import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/settings";

const PWA_ICONS: MetadataRoute.Manifest["icons"] = [
  {
    src: "/pwa/app-icon.jpg",
    sizes: "512x512",
    type: "image/jpeg",
    purpose: "any",
  },
  {
    src: "/pwa/app-icon.jpg",
    sizes: "512x512",
    type: "image/jpeg",
    purpose: "maskable",
  },
];

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await getSiteSettings();
  const startUrl = "/insights";

  if (!s.pwaEnabled) {
    return {
      name: s.siteName,
      short_name: (s.pwaShortName ?? s.siteName).slice(0, 32),
      start_url: startUrl,
      display: "browser",
      icons: PWA_ICONS,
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
    background_color: "#064722",
    theme_color: "#064722",
    orientation: "portrait-primary",
    icons: PWA_ICONS,
  };
}