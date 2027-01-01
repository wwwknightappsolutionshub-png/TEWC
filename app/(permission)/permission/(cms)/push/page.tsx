import { updatePwaPushSettingsAction } from "@/app/actions/push-pwa";
import { CmsForm } from "@/components/cms/CmsForm";
import { PushSendForm } from "@/components/cms/PushSendForm";
import { getSessionUser } from "@/lib/auth";
import { isPushConfigured } from "@/lib/push/vapid";
import { countPushSubscriptions } from "@/lib/push/subscriptions";
import { getSiteSettings } from "@/lib/settings";
import { cms as ui } from "../../cms-classes";

export default async function PushNotificationsPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return (
      <div className={`${ui.page} ${ui.pageFluid}`}>
        <p className={ui.alertInfo}>Admin only.</p>
      </div>
    );
  }

  const [s, subscriberCount] = await Promise.all([getSiteSettings(), countPushSubscriptions()]);
  const vapidOk = isPushConfigured();

  return (
    <div className={`${ui.page} ${ui.pageFluid}`}>
      <div className={ui.pageHeader}>
        <div>
          <h1>PWA &amp; push</h1>
          <p className={ui.lead}>
            Installable web app plus browser push for readers. Requires HTTPS in production and VAPID
            keys on the server.
          </p>
        </div>
      </div>

      {!vapidOk ? (
        <p className={ui.alertInfo}>
          Web Push is not configured yet. Run{" "}
          <code>npx tsx scripts/generate-vapid-keys.ts</code> and set{" "}
          <code>VAPID_PUBLIC_KEY</code>, <code>VAPID_PRIVATE_KEY</code>, and{" "}
          <code>VAPID_SUBJECT</code> (e.g. <code>mailto:you@company.com</code>) in your environment,
          then restart the server.
        </p>
      ) : (
        <p className={ui.alertInfo} style={{ background: "rgb(6 71 34 / 8%)", borderColor: "rgb(6 71 34 / 20%)" }}>
          VAPID keys detected. <strong>{subscriberCount}</strong> active subscription
          {subscriberCount === 1 ? "" : "s"} stored.
        </p>
      )}

      <CmsForm
        className={`${ui.card} ${ui.settingsForm}`}
        action={updatePwaPushSettingsAction}
        successMessage="PWA settings saved."
      >
        <div className={ui.formGrid}>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.label} style={{ marginBottom: "0.75rem", fontSize: "1rem" }}>
              Progressive Web App
            </p>
          </div>
          <div className={ui.field}>
            <label className={ui.checkboxRow}>
              <input type="checkbox" name="pwaEnabled" defaultChecked={s.pwaEnabled} />
              Enable installable PWA (manifest + icons)
            </label>
          </div>
          <div className={ui.field}>
            <label className={ui.checkboxRow}>
              <input
                type="checkbox"
                name="pushNotificationsEnabled"
                defaultChecked={s.pushNotificationsEnabled}
              />
              Offer push notification opt-in on the public site
            </label>
          </div>
          <div className={ui.field}>
            <label className={ui.label} htmlFor="pwaShortName">
              Short name (home screen)
            </label>
            <input
              className={ui.input}
              id="pwaShortName"
              name="pwaShortName"
              maxLength={32}
              defaultValue={s.pwaShortName ?? ""}
            />
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="pwaDescription">
              App description
            </label>
            <textarea
              className={ui.textarea}
              id="pwaDescription"
              name="pwaDescription"
              rows={2}
              maxLength={500}
              defaultValue={s.pwaDescription ?? ""}
            />
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <p className={ui.label} style={{ marginBottom: "0.5rem", fontSize: "1rem" }}>
              App install prompt (mobile &amp; tablet)
            </p>
          </div>
          <div className={ui.field}>
            <label className={ui.checkboxRow}>
              <input
                type="checkbox"
                name="pwaInstallPromptEnabled"
                defaultChecked={s.pwaInstallPromptEnabled !== false}
              />
              Show install prompt (separate from push notifications)
            </label>
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="pwaInstallPromptMessage">
              Install prompt message
            </label>
            <textarea
              className={ui.textarea}
              id="pwaInstallPromptMessage"
              name="pwaInstallPromptMessage"
              rows={3}
              maxLength={400}
              defaultValue={s.pwaInstallPromptMessage ?? ""}
            />
          </div>
          <div className={`${ui.field} ${ui.fieldFull}`}>
            <label className={ui.label} htmlFor="pushPromptMessage">
              Opt-in banner message
            </label>
            <input
              className={ui.input}
              id="pushPromptMessage"
              name="pushPromptMessage"
              maxLength={280}
              defaultValue={s.pushPromptMessage ?? ""}
            />
          </div>
          <p className={`${ui.hint} ${ui.fieldFull}`}>
            Replace <code>/public/pwa/icon.svg</code> with your brand icon (512px PNG recommended for
            best store support). Service worker: <code>/public/sw.js</code>.
          </p>
        </div>
        <button className={ui.btnPrimary} type="submit">
          Save PWA settings
        </button>
      </CmsForm>

      <div className={`${ui.card} ${ui.settingsForm}`} style={{ marginTop: "1.25rem", padding: "1.25rem" }}>
        <h2 style={{ margin: "0 0 0.5rem", fontSize: "1.15rem", color: "var(--color-brand-primary)" }}>
          Send push notification
        </h2>
        <p className={ui.hint} style={{ marginTop: 0 }}>
          Delivers to all subscribers. Use after publishing a high-priority insight or announcement.
          Browsers may batch or delay delivery.
        </p>
        <PushSendForm disabled={!vapidOk || subscriberCount === 0} />
      </div>
    </div>
  );
}