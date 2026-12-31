import type { Metadata } from "next";
import Link from "next/link";
import { ActionFeedbackProvider } from "@/components/ActionFeedback";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { PwaPushClient } from "@/components/PwaPushClient";
import { SiteFooter } from "@/components/SiteFooter";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import { getSiteSettings } from "@/lib/settings";
import styles from "./site-chrome.module.css";

const settingsFallback = {
  siteName: "TEWC Insights",
  ctaLabel: "Become a member",
  ctaHref: "/insights",
  footerText:
    "Practical accounting, tax, and business guidance for owners, finance teams, and advisers.",
  footerCopyright: "TEWC. All rights reserved.",
};

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  const origin = resolvePublicSiteOrigin(s);
  const description = s.seoDefaultMetaDescription ?? s.footerText;
  const ogImage = s.seoDefaultOgImageUrl ? `${origin}${s.seoDefaultOgImageUrl}` : undefined;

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
      siteName: s.siteName,
      description,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  let settings = settingsFallback;
  let pwa = {
    pushBanner: false,
    promptMessage: "Get notified when we publish new insights.",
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
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <span className={styles.brandAccent} aria-hidden />
          <Link className={styles.brandLink} href="/insights">
            {settings.siteName}
          </Link>
        </div>
      </header>
      <main>{children}</main>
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