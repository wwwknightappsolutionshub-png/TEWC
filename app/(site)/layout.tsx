import type { Metadata } from "next";
import { ActionFeedbackProvider } from "@/components/ActionFeedback";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { PwaInstallClient } from "@/components/PwaInstallClient";
import { PwaPushClient } from "@/components/PwaPushClient";
import { SitePublicHeader } from "@/components/SitePublicHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import {
  DEFAULT_OG_SITE_TITLE,
  DEFAULT_SEO_DESCRIPTION,
  resolveOgImageUrl,
} from "@/lib/seo-defaults";
import { getSiteSettings } from "@/lib/settings";
/** Public site HTML always reflects live CMS data. */
export const dynamic = "force-dynamic";

const settingsFallback = {
  siteName: DEFAULT_OG_SITE_TITLE,
  ctaLabel: "Become a member",
  ctaHref: "/insights",
  footerText: DEFAULT_SEO_DESCRIPTION,
  footerCopyright: "TEWC. All rights reserved.",
};

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const origin = resolvePublicSiteOrigin(s);
  const description =
    s.seoDefaultMetaDescription ?? s.footerText ?? DEFAULT_SEO_DESCRIPTION;
  const ogImage = resolveOgImageUrl(origin, s.seoDefaultOgImageUrl);
  const ogTitle = s.siteName || DEFAULT_OG_SITE_TITLE;

  const verification: Metadata["verification"] = {};
  if (s.googleSiteVerification) verification.google = s.googleSiteVerification;
  if (s.bingSiteVerification) {
    verification.other = { "msvalidate.01": s.bingSiteVerification };
  }

  return {
    metadataBase: new URL(origin),
    title: {
      default: s.siteName,
      template: `%s | ${s.siteName}`,
    },
    description,
    robots: s.seoRobotsIndex
      ? { index: true, follow: true }
      : { index: false, follow: false },
    ...(Object.keys(verification).length > 0 ? { verification } : {}),
    openGraph: {
      type: "website",
      siteName: ogTitle,
      title: ogTitle,
      description,
      images: [{ url: ogImage, alt: ogTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [ogImage],
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  let settings = settingsFallback;
  let pwa = {
    pushBanner: false,
    promptMessage: "Get notified when we publish new insights.",
    installEnabled: true,
    installMessage:
      "Install Money Wisdom Journal for quick offline access and a home-screen shortcut to new insights.",
  };
  let tracking = {
    googleAnalyticsId: null as string | null,
    googleAnalyticsEnabled: false,
    facebookPixelId: null as string | null,
    facebookPixelEnabled: false,
    privacyPolicyHtml: null as string | null,
    socialInstagramUrl: null as string | null,
    socialFacebookUrl: null as string | null,
    socialXUrl: null as string | null,
  };

  try {
    const s = await getSiteSettings();
    settings = { ...settingsFallback, ...s };
    pwa = {
      pushBanner: Boolean(s.pwaEnabled && s.pushNotificationsEnabled),
      promptMessage: s.pushPromptMessage ?? "Get notified when we publish new insights.",
      installEnabled: s.pwaInstallPromptEnabled !== false,
      installMessage:
        s.pwaInstallPromptMessage ??
        "Install Money Wisdom Journal for quick offline access and a home-screen shortcut to new insights.",
    };
    tracking = {
      googleAnalyticsId: s.googleAnalyticsId,
      googleAnalyticsEnabled: s.googleAnalyticsEnabled,
      facebookPixelId: s.facebookPixelId,
      facebookPixelEnabled: s.facebookPixelEnabled,
      privacyPolicyHtml: s.privacyPolicyHtml,
      socialInstagramUrl: s.socialInstagramUrl,
      socialFacebookUrl: s.socialFacebookUrl,
      socialXUrl: s.socialXUrl,
    };
  } catch {
    /* no database at build */
  }

  return (
    <ActionFeedbackProvider>
      <AnalyticsScripts
        googleAnalyticsId={tracking.googleAnalyticsId}
        googleAnalyticsEnabled={tracking.googleAnalyticsEnabled}
        facebookPixelId={tracking.facebookPixelId}
        facebookPixelEnabled={tracking.facebookPixelEnabled}
      />
      <SitePublicHeader siteName={settings.siteName} />
      <main>{children}</main>
      <PwaInstallClient enabled={pwa.installEnabled} message={pwa.installMessage} />
      <PwaPushClient enabled={pwa.pushBanner} promptMessage={pwa.promptMessage} />
      <SiteFooter
        footerCopyright={settings.footerCopyright ?? settingsFallback.footerCopyright}
        socialInstagramUrl={tracking.socialInstagramUrl}
        socialFacebookUrl={tracking.socialFacebookUrl}
        socialXUrl={tracking.socialXUrl}
      />
    </ActionFeedbackProvider>
  );
}