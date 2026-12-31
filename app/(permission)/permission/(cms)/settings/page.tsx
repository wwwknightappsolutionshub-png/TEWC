import { getSiteSettings } from "@/lib/settings";
import { listMedia } from "@/lib/media";
import { updateSiteSettingsAction } from "@/app/actions/settings";
import { CmsForm } from "@/components/cms/CmsForm";
import { getSessionUser } from "@/lib/auth";
import { cms as ui } from "../../cms-classes";

export default async function SiteSettingsPage() {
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

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>Site settings</h1>
          <p className={ui.lead}>Public site name, CTA, footer, and insights hero.</p>
        </div>
      </div>

      <CmsForm
        className={`${ui.card} ${ui.settingsForm}`}
        action={updateSiteSettingsAction}
        successMessage="Site settings saved."
      >
        <div className={ui.formGrid}>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="siteName">
              Site name
            </label>
            <input
              className={ui.input}
              id="siteName"
              name="siteName"
              defaultValue={s.siteName}
              required
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="ctaLabel">
              CTA label
            </label>
            <input
              className={ui.input}
              id="ctaLabel"
              name="ctaLabel"
              defaultValue={s.ctaLabel}
              required
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="ctaHref">
              CTA link
            </label>
            <input
              className={ui.input}
              id="ctaHref"
              name="ctaHref"
              defaultValue={s.ctaHref}
              required
            />
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.label} style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>
              /insights hero (full width)
            </p>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="insightsHeroTitle">
              Hero title
            </label>
            <input
              className={ui.input}
              id="insightsHeroTitle"
              name="insightsHeroTitle"
              defaultValue={s.insightsHeroTitle}
              required
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="insightsHeroMediaId">
              Hero background image
            </label>
            <select
              className={ui.select}
              id="insightsHeroMediaId"
              name="insightsHeroMediaId"
              defaultValue={s.insightsHeroMediaId ?? ""}
            >
              <option value="">Green gradient (no image)</option>
              {imageMedia.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.alt || m.url.split("/").pop() || m.id}
                </option>
              ))}
            </select>
            <p className={ui.hint}>
              Upload images under <strong>Media</strong>, then select here. Text stays readable with a
              dark overlay.
            </p>
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="insightsHeroLead">
              Hero intro text
            </label>
            <textarea
              className={ui.textarea}
              id="insightsHeroLead"
              name="insightsHeroLead"
              defaultValue={s.insightsHeroLead}
              rows={3}
              required
            />
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.label} style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>
              Footer social &amp; legal
            </p>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="socialInstagramUrl">
              Instagram URL
            </label>
            <input
              className={ui.input}
              id="socialInstagramUrl"
              name="socialInstagramUrl"
              type="url"
              placeholder="https://instagram.com/..."
              defaultValue={s.socialInstagramUrl ?? ""}
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="socialFacebookUrl">
              Facebook URL
            </label>
            <input
              className={ui.input}
              id="socialFacebookUrl"
              name="socialFacebookUrl"
              type="url"
              placeholder="https://facebook.com/..."
              defaultValue={s.socialFacebookUrl ?? ""}
            />
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="socialXUrl">
              X (Twitter) URL
            </label>
            <input
              className={ui.input}
              id="socialXUrl"
              name="socialXUrl"
              type="url"
              placeholder="https://x.com/..."
              defaultValue={s.socialXUrl ?? ""}
            />
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.hint} style={{ marginTop: 0 }}>
              Leave a field blank to hide that icon in the footer. Public page:{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer">
                /privacy
              </a>
            </p>
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="privacyPolicyHtml">
              Privacy policy (HTML)
            </label>
            <textarea
              className={ui.textarea}
              id="privacyPolicyHtml"
              name="privacyPolicyHtml"
              defaultValue={s.privacyPolicyHtml ?? ""}
              rows={14}
            />
            <p className={ui.hint}>
              Shown on <strong>/privacy</strong>. Basic HTML (headings, paragraphs, links) is allowed.
              Clear all content to hide the privacy link in the footer.
            </p>
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="footerText">
              Footer about text
            </label>
            <textarea
              className={ui.textarea}
              id="footerText"
              name="footerText"
              defaultValue={s.footerText}
              rows={3}
              required
            />
            <p className={ui.hint}>Shown under the site name in the public footer.</p>
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="footerCopyright">
              Copyright line
            </label>
            <input
              className={ui.input}
              id="footerCopyright"
              name="footerCopyright"
              defaultValue={s.footerCopyright ?? "TEWC. All rights reserved."}
              maxLength={300}
              required
            />
            <p className={ui.hint}>
              Appears as © [year] plus this text (year updates automatically).
            </p>
          </div>
        </div>
        <button className={ui.btnPrimary} type="submit">
          Save settings
        </button>
      </CmsForm>
    </div>
  );
}