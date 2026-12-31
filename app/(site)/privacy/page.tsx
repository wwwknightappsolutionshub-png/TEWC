import type { Metadata } from "next";
import { ArticleBody } from "@/components/ArticleBody";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import article from "@/app/(site)/article-layout.module.css";
import { DEFAULT_PRIVACY_POLICY_HTML, getSiteSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSiteSettings();
  return {
    title: "Privacy policy",
    description: s.seoDefaultMetaDescription ?? undefined,
    robots: s.seoRobotsIndex ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function PrivacyPolicyPage() {
  let html = DEFAULT_PRIVACY_POLICY_HTML;
  let siteName = "TEWC Insights";
  try {
    const s = await getSiteSettings();
    siteName = s.siteName;
    html = s.privacyPolicyHtml?.trim() || DEFAULT_PRIVACY_POLICY_HTML;
  } catch {
    /* no database */
  }

  return (
    <article className={article.articlePage}>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/insights" },
          { label: "Privacy policy" },
        ]}
      />
      <ArticleBody html={html} />
      <p className={article.articleFootnote}>{siteName}</p>
    </article>
  );
}