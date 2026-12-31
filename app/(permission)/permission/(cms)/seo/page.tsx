import { updateSeoMarketingAction } from "@/app/actions/seo-marketing";
import { CmsForm } from "@/components/cms/CmsForm";
import { getSessionUser } from "@/lib/auth";
import { listMedia } from "@/lib/media";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import { getSiteSettings } from "@/lib/settings";
import { cms as ui } from "../../cms-classes";

export default async function SeoMarketingPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return (
      <div className={`${ui.page} ${ui.pageFluid}`}>
        <p className={ui.alertInfo}>Admin only.</p>
      </div>
    );
  }

  const [s, mediaItems] = await Promise.all([getSiteSettings(), listMedia()]);
  const imageMedia = mediaItems.filter((m) => m.mimeType.startsWith("image/"));
  const effectiveOrigin = resolvePublicSiteOrigin(s);

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>SEO &amp; tracking</h1>
          <p className={ui.lead}>
            Default search/social metadata, verification tags, Google Analytics, and Facebook Pixel.
            Scripts load on the public site only when enabled and configured.
          </p>
        </div>
      </div>

      <CmsForm
        className={`${ui.card} ${ui.settingsForm}`}
        action={updateSeoMarketingAction}
        successMessage="SEO and tracking settings saved."
      >
        <div className={ui.formGrid}>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.label} style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>
              SEO defaults
            </p>
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="seoCanonicalBaseUrl">
              Canonical site URL
            </label>
            <input
              className={ui.input}
              id="seoCanonicalBaseUrl"
              name="seoCanonicalBaseUrl"
              type="url"
              placeholder="https://www.example.com"
              defaultValue={s.seoCanonicalBaseUrl ?? ""}
            />
            <p className={ui.hint}>
              Used for canonical links and Open Graph URLs. Effective origin now:{" "}
              <strong>{effectiveOrigin}</strong> (falls back to <code>SITE_URL</code> env when blank).
            </p>
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="seoDefaultMetaDescription">
              Default meta description
            </label>
            <textarea
              className={ui.textarea}
              id="seoDefaultMetaDescription"
              name="seoDefaultMetaDescription"
              rows={3}
              maxLength={500}
              defaultValue={s.seoDefaultMetaDescription ?? ""}
            />
            <p className={ui.hint}>
              Used when a page does not set its own description (site layout default).
            </p>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="seoDefaultOgMediaId">
              Default social share image
            </label>
            <select
              className={ui.select}
              id="seoDefaultOgMediaId"
              name="seoDefaultOgMediaId"
              defaultValue={s.seoDefaultOgMediaId ?? ""}
            >
              <option value="">None</option>
              {imageMedia.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.alt || m.url.split("/").pop() || m.id}
                </option>
              ))}
            </select>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="seoRobotsIndex">
              Search indexing
            </label>
            <select
              className={ui.select}
              id="seoRobotsIndex"
              name="seoRobotsIndex"
              defaultValue={s.seoRobotsIndex ? "on" : "off"}
            >
              <option value="on">Allow index, follow (default)</option>
              <option value="off">Noindex, nofollow (staging)</option>
            </select>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="googleSiteVerification">
              Google Search Console verification
            </label>
            <input
              className={ui.input}
              id="googleSiteVerification"
              name="googleSiteVerification"
              placeholder="content token from meta tag"
              defaultValue={s.googleSiteVerification ?? ""}
              autoComplete="off"
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="bingSiteVerification">
              Bing Webmaster verification
            </label>
            <input
              className={ui.input}
              id="bingSiteVerification"
              name="bingSiteVerification"
              placeholder="msvalidate.01 content token"
              defaultValue={s.bingSiteVerification ?? ""}
              autoComplete="off"
            />
          </div>

          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.label} style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>
              Google Analytics (GA4)
            </p>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="googleAnalyticsId">
              Measurement ID
            </label>
            <input
              className={ui.input}
              id="googleAnalyticsId"
              name="googleAnalyticsId"
              placeholder="G-XXXXXXXXXX"
              defaultValue={s.googleAnalyticsId ?? ""}
              autoComplete="off"
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="googleAnalyticsEnabled">
              Enable on public site
            </label>
            <label className={ui.checkboxRow}>
              <input
                type="checkbox"
                id="googleAnalyticsEnabled"
                name="googleAnalyticsEnabled"
                defaultChecked={s.googleAnalyticsEnabled}
              />
              Load Google tag when a valid ID is saved
            </label>
          </div>

          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.label} style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>
              Facebook Pixel
            </p>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="facebookPixelId">
              Pixel ID
            </label>
            <input
              className={ui.input}
              id="facebookPixelId"
              name="facebookPixelId"
              placeholder="123456789012345"
              defaultValue={s.facebookPixelId ?? ""}
              inputMode="numeric"
              autoComplete="off"
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="facebookPixelEnabled">
              Enable on public site
            </label>
            <label className={ui.checkboxRow}>
              <input
                type="checkbox"
                id="facebookPixelEnabled"
                name="facebookPixelEnabled"
                defaultChecked={s.facebookPixelEnabled}
              />
              Load Meta Pixel when a valid numeric ID is saved
            </label>
          </div>
        </div>
        <button className={ui.btnPrimary} type="submit">
          Save SEO &amp; tracking
        </button>
      </CmsForm>
    </div>
  );
}