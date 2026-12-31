export const DEFAULT_OG_IMAGE_PATH = "/og/money-wisdom-journal.jpg";

export const DEFAULT_OG_SITE_TITLE = "TEWC Money Wisdom Journal";

/** Default meta / Open Graph description for the public site. */
export const DEFAULT_SEO_DESCRIPTION =
  "Beyond Financial Wishes. Where biblical wisdom challenges conventional thinking about money. We believe financial transformation begins not with the resources in our hands, but with the renewal of the mind that manages them.";

export function resolveOgImageUrl(origin: string, cmsOgPath: string | null | undefined): string {
  const path = cmsOgPath?.trim() || DEFAULT_OG_IMAGE_PATH;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}