import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { media, siteSettings } from "@/drizzle/schema";
import {
  DEFAULT_OG_SITE_TITLE,
  DEFAULT_OG_IMAGE_PATH,
  DEFAULT_SEO_DESCRIPTION,
} from "@/lib/seo-defaults";

export const DEFAULT_PRIVACY_POLICY_HTML = `<h1>Privacy policy</h1>
<p>We respect your privacy. This page explains what information we collect when you use our insights site, how we use it, and your choices.</p>
<h2>Information we collect</h2>
<p>When you leave a comment, we store the name and comment you provide. If you opt in, we use your email only to notify you when your comment is approved—it is not displayed publicly.</p>
<h2>Contact</h2>
<p>For privacy questions, please use the contact link in the site footer.</p>`;

const defaults = {
  id: 1,
  siteName: DEFAULT_OG_SITE_TITLE,
  ctaLabel: "Become a member",
  ctaHref: "/insights",
  footerText: DEFAULT_SEO_DESCRIPTION,
  footerCopyright: "TEWC. All rights reserved.",
  insightsHeroTitle: "Money Wisdom Journal",
  insightsHeroLead: DEFAULT_SEO_DESCRIPTION,
  insightsHeroMediaId: null as string | null,
  insightsHeroImageUrl: null as string | null,
  socialInstagramUrl: null as string | null,
  socialFacebookUrl: null as string | null,
  socialXUrl: null as string | null,
  privacyPolicyHtml: DEFAULT_PRIVACY_POLICY_HTML,
  seoDefaultMetaDescription: DEFAULT_SEO_DESCRIPTION,
  seoDefaultOgMediaId: null as string | null,
  seoDefaultOgImageUrl: DEFAULT_OG_IMAGE_PATH,
  seoRobotsIndex: true,
  seoCanonicalBaseUrl: null as string | null,
  googleSiteVerification: null as string | null,
  bingSiteVerification: null as string | null,
  googleAnalyticsId: null as string | null,
  googleAnalyticsEnabled: false,
  facebookPixelId: null as string | null,
  facebookPixelEnabled: false,
  pwaEnabled: false,
  pwaShortName: "TEWC" as string | null,
  pwaDescription:
    "Accounting and tax insights you can read offline or install as an app." as string | null,
  pushNotificationsEnabled: false,
  pushPromptMessage: "Get notified when we publish new insights." as string | null,
  pwaInstallPromptEnabled: true,
  pwaInstallPromptMessage:
    "Install Money Wisdom Journal for quick offline access and a home-screen shortcut to new insights." as
      | string
      | null,
};

export type SiteSettingsView = typeof defaults;

export async function getSiteSettings(): Promise<SiteSettingsView> {
  try {
    const heroMedia = alias(media, "insights_hero_media");
    const ogMedia = alias(media, "seo_default_og_media");
    const rows = await db
      .select({
        id: siteSettings.id,
        siteName: siteSettings.siteName,
        ctaLabel: siteSettings.ctaLabel,
        ctaHref: siteSettings.ctaHref,
        footerText: siteSettings.footerText,
        footerCopyright: siteSettings.footerCopyright,
        insightsHeroTitle: siteSettings.insightsHeroTitle,
        insightsHeroLead: siteSettings.insightsHeroLead,
        insightsHeroMediaId: siteSettings.insightsHeroMediaId,
        insightsHeroImageUrl: heroMedia.url,
        socialInstagramUrl: siteSettings.socialInstagramUrl,
        socialFacebookUrl: siteSettings.socialFacebookUrl,
        socialXUrl: siteSettings.socialXUrl,
        privacyPolicyHtml: siteSettings.privacyPolicyHtml,
        seoDefaultMetaDescription: siteSettings.seoDefaultMetaDescription,
        seoDefaultOgMediaId: siteSettings.seoDefaultOgMediaId,
        seoDefaultOgImageUrl: ogMedia.url,
        seoRobotsIndex: siteSettings.seoRobotsIndex,
        seoCanonicalBaseUrl: siteSettings.seoCanonicalBaseUrl,
        googleSiteVerification: siteSettings.googleSiteVerification,
        bingSiteVerification: siteSettings.bingSiteVerification,
        googleAnalyticsId: siteSettings.googleAnalyticsId,
        googleAnalyticsEnabled: siteSettings.googleAnalyticsEnabled,
        facebookPixelId: siteSettings.facebookPixelId,
        facebookPixelEnabled: siteSettings.facebookPixelEnabled,
        pwaEnabled: siteSettings.pwaEnabled,
        pwaShortName: siteSettings.pwaShortName,
        pwaDescription: siteSettings.pwaDescription,
        pushNotificationsEnabled: siteSettings.pushNotificationsEnabled,
        pushPromptMessage: siteSettings.pushPromptMessage,
        pwaInstallPromptEnabled: siteSettings.pwaInstallPromptEnabled,
        pwaInstallPromptMessage: siteSettings.pwaInstallPromptMessage,
      })
      .from(siteSettings)
      .leftJoin(heroMedia, eq(siteSettings.insightsHeroMediaId, heroMedia.id))
      .leftJoin(ogMedia, eq(siteSettings.seoDefaultOgMediaId, ogMedia.id))
      .where(eq(siteSettings.id, 1))
      .limit(1);
    const row = rows[0];
    if (!row) return { ...defaults };
    return {
      ...row,
      insightsHeroMediaId: row.insightsHeroMediaId ?? null,
      insightsHeroImageUrl: row.insightsHeroImageUrl ?? null,
      socialInstagramUrl: row.socialInstagramUrl ?? null,
      socialFacebookUrl: row.socialFacebookUrl ?? null,
      socialXUrl: row.socialXUrl ?? null,
      privacyPolicyHtml: row.privacyPolicyHtml ?? DEFAULT_PRIVACY_POLICY_HTML,
      seoDefaultMetaDescription:
        row.seoDefaultMetaDescription ?? defaults.seoDefaultMetaDescription,
      seoDefaultOgMediaId: row.seoDefaultOgMediaId ?? null,
      seoDefaultOgImageUrl:
        row.seoDefaultOgImageUrl ?? defaults.seoDefaultOgImageUrl,
      seoRobotsIndex: row.seoRobotsIndex ?? true,
      seoCanonicalBaseUrl: row.seoCanonicalBaseUrl ?? null,
      googleSiteVerification: row.googleSiteVerification ?? null,
      bingSiteVerification: row.bingSiteVerification ?? null,
      googleAnalyticsId: row.googleAnalyticsId ?? null,
      googleAnalyticsEnabled: Boolean(row.googleAnalyticsEnabled && row.googleAnalyticsId),
      facebookPixelId: row.facebookPixelId ?? null,
      facebookPixelEnabled: Boolean(row.facebookPixelEnabled && row.facebookPixelId),
      pwaEnabled: Boolean(row.pwaEnabled),
      pwaShortName: row.pwaShortName ?? defaults.pwaShortName,
      pwaDescription: row.pwaDescription ?? defaults.pwaDescription,
      pushNotificationsEnabled: Boolean(row.pwaEnabled && row.pushNotificationsEnabled),
      pushPromptMessage: row.pushPromptMessage ?? defaults.pushPromptMessage,
      pwaInstallPromptEnabled: row.pwaInstallPromptEnabled ?? defaults.pwaInstallPromptEnabled,
      pwaInstallPromptMessage:
        row.pwaInstallPromptMessage ?? defaults.pwaInstallPromptMessage,
    };
  } catch {
    return { ...defaults };
  }
}