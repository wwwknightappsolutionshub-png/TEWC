import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { mailingListSubscribers } from "@/drizzle/schema";
import {
  buildMailingConfirmUrl,
  buildMailingUnsubscribeUrl,
  normalizeSubscriberEmail,
  signMailingUnsubscribe,
} from "@/lib/mailing-list/tokens";
import {
  notifyModeratorsNewMailingSubscriber,
  sendBrandedEmail,
} from "@/lib/email";
import { sanitizeSubscriberName } from "@/lib/mailing-list/validation";
import { brandedEmailHtml } from "@/lib/email/branded-layout";
import { resolvePublicSiteOrigin } from "@/lib/public-site-url";
import { getSiteSettings } from "@/lib/settings";

export type MailingSubscribeInput = {
  name: string;
  email: string;
  consentText: string;
  consentAt: Date;
  signupIp: string | null;
};

export async function listMailingListForAdmin() {
  return db
    .select({
      id: mailingListSubscribers.id,
      name: mailingListSubscribers.name,
      email: mailingListSubscribers.email,
      consentAt: mailingListSubscribers.consentAt,
      subscribedAt: mailingListSubscribers.subscribedAt,
      confirmedAt: mailingListSubscribers.confirmedAt,
      unsubscribedAt: mailingListSubscribers.unsubscribedAt,
      signupIp: mailingListSubscribers.signupIp,
    })
    .from(mailingListSubscribers)
    .orderBy(desc(mailingListSubscribers.subscribedAt));
}

export async function listActiveMailingSubscribers() {
  return db
    .select({
      id: mailingListSubscribers.id,
      name: mailingListSubscribers.name,
      email: mailingListSubscribers.email,
      subscribedAt: mailingListSubscribers.subscribedAt,
    })
    .from(mailingListSubscribers)
    .where(
      and(
        isNull(mailingListSubscribers.unsubscribedAt),
        isNotNull(mailingListSubscribers.confirmedAt),
      ),
    )
    .orderBy(desc(mailingListSubscribers.subscribedAt));
}

/**
 * Single opt-in: always succeeds from the API (no enumeration); welcome mail + moderator notify when newly active.
 */
export async function subscribeToMailingList(
  input: MailingSubscribeInput,
): Promise<{ ok: true } | { ok: false; code: "invalid" }> {
  const email = normalizeSubscriberEmail(input.email);
  const name = sanitizeSubscriberName(input.name);
  if (!email.includes("@") || name.length < 1) return { ok: false, code: "invalid" };

  const existing = await db
    .select()
    .from(mailingListSubscribers)
    .where(eq(mailingListSubscribers.email, email))
    .limit(1);

  const now = input.consentAt;
  const confirmedAt = now;

  if (existing[0]) {
    const row = existing[0];
    if (!row.unsubscribedAt && row.confirmedAt) {
      return { ok: true };
    }
    if (!row.unsubscribedAt && !row.confirmedAt) {
      await db
        .update(mailingListSubscribers)
        .set({ name, confirmedAt, consentText: input.consentText, consentAt: now })
        .where(eq(mailingListSubscribers.id, row.id));
      await deliverSingleOptInEmails(email, name, row.id);
      return { ok: true };
    }
    await db
      .update(mailingListSubscribers)
      .set({
        name,
        consentText: input.consentText,
        consentAt: now,
        signupIp: input.signupIp,
        subscribedAt: now,
        confirmedAt,
        unsubscribedAt: null,
        unsubscribeTokenHash: signMailingUnsubscribe(row.id),
      })
      .where(eq(mailingListSubscribers.id, row.id));
    await deliverSingleOptInEmails(email, name, row.id);
    return { ok: true };
  }

  const [inserted] = await db
    .insert(mailingListSubscribers)
    .values({
      email,
      name,
      consentText: input.consentText,
      consentAt: now,
      signupIp: input.signupIp,
      subscribedAt: now,
      confirmedAt,
      unsubscribeTokenHash: "pending",
    })
    .returning({ id: mailingListSubscribers.id });

  const id = inserted!.id;
  await db
    .update(mailingListSubscribers)
    .set({ unsubscribeTokenHash: signMailingUnsubscribe(id) })
    .where(eq(mailingListSubscribers.id, id));

  await deliverSingleOptInEmails(email, name, id);
  return { ok: true };
}

async function deliverSingleOptInEmails(to: string, name: string, subscriberId: string) {
  try {
    const welcome = await sendMailingWelcomeEmail(to, name, subscriberId);
    if (!welcome.sent) {
      console.warn("[mailing-list] welcome email not sent", welcome.reason, { to });
    }
  } catch (e) {
    console.error("[mailing-list] welcome email failed", e);
  }
  try {
    const mod = await notifyModeratorsNewMailingSubscriber(name, to);
    if (!mod.sent && mod.reason !== "no_moderator") {
      console.warn("[mailing-list] moderator notify not sent", mod.reason);
    }
  } catch (e) {
    console.error("[mailing-list] moderator notify failed", e);
  }
}

export async function confirmMailingBySignedLink(
  subscriberId: string,
  sig: string,
): Promise<"ok" | "invalid" | "already"> {
  const { verifyMailingConfirm } = await import("@/lib/mailing-list/tokens");
  if (!verifyMailingConfirm(subscriberId, sig)) return "invalid";
  const row = await db
    .select()
    .from(mailingListSubscribers)
    .where(eq(mailingListSubscribers.id, subscriberId))
    .limit(1);
  const sub = row[0];
  if (!sub) return "invalid";
  if (sub.unsubscribedAt) return "invalid";
  if (sub.confirmedAt) return "already";
  const confirmedAt = new Date();
  await db
    .update(mailingListSubscribers)
    .set({ confirmedAt })
    .where(eq(mailingListSubscribers.id, sub.id));
  await sendMailingWelcomeEmail(sub.email, sub.name, sub.id);
  return "ok";
}

export async function unsubscribeBySignedLink(
  subscriberId: string,
  sig: string,
): Promise<"ok" | "invalid" | "already"> {
  const { verifyMailingUnsubscribe } = await import("@/lib/mailing-list/tokens");
  if (!verifyMailingUnsubscribe(subscriberId, sig)) return "invalid";
  const row = await db
    .select()
    .from(mailingListSubscribers)
    .where(eq(mailingListSubscribers.id, subscriberId))
    .limit(1);
  const sub = row[0];
  if (!sub) return "invalid";
  if (sub.unsubscribedAt) return "already";
  await db
    .update(mailingListSubscribers)
    .set({ unsubscribedAt: new Date() })
    .where(eq(mailingListSubscribers.id, sub.id));
  return "ok";
}

async function sendMailingConfirmEmail(to: string, name: string, subscriberId: string) {
  const settings = await getSiteSettings();
  const origin = resolvePublicSiteOrigin(settings);
  const confirmUrl = buildMailingConfirmUrl(origin, subscriberId);
  const bodyHtml = `
<p>Hi ${escape(name)},</p>
<p>Please confirm that you want to join our mailing list. Click the button below (this link expires when you confirm).</p>
<p style="margin-top:24px;"><a href="${confirmUrl}" style="display:inline-block;background:#064722;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">Confirm subscription</a></p>
<p style="margin-top:16px;font-size:13px;color:#4b5563;">If you did not request this, you can ignore this email.</p>`;
  const html = brandedEmailHtml({
    siteName: settings.siteName,
    heading: "Confirm your subscription",
    preheader: "One more step to join our mailing list.",
    bodyHtml,
    footerExtra: `Confirmation request for ${escapeHtmlSite(settings.siteName)}.`,
  });
  await sendBrandedEmail(
    to,
    `Confirm your subscription — ${settings.siteName}`,
    html,
    `Confirm your subscription: ${confirmUrl}`,
  );
}

async function sendMailingWelcomeEmail(to: string, name: string, subscriberId: string) {
  const settings = await getSiteSettings();
  const origin = resolvePublicSiteOrigin(settings);
  const unsubscribeUrl = buildMailingUnsubscribeUrl(origin, subscriberId);
  const bodyHtml = `
<p>Hi ${escape(name)},</p>
<p>Thanks for joining our mailing list. We will send occasional updates when new insights are published.</p>
<p style="margin-top:24px;"><a href="${unsubscribeUrl}" style="color:#064722;font-weight:600;">Unsubscribe</a> from this list at any time.</p>`;
  const html = brandedEmailHtml({
    siteName: settings.siteName,
    heading: "We Are Glad To Have You On Our List",
    preheader: "You are subscribed to our mailing list.",
    bodyHtml,
    footerExtra: `You received this because you joined our mailing list at ${escapeHtmlSite(settings.siteName)}.`,
  });
  return sendBrandedEmail(
    to,
    `Welcome to ${settings.siteName}`,
    html,
    `Thanks for subscribing, ${name}. Unsubscribe: ${unsubscribeUrl}`,
  );
}

export async function notifySubscribersNewPost(options: {
  title: string;
  excerpt: string;
  slug: string;
  heroImageUrl: string | null;
  siteOrigin: string;
  siteName: string;
}) {
  const subs = await listActiveMailingSubscribers();
  if (subs.length === 0) return { sent: 0 };

  const postUrl = `${options.siteOrigin}/insights/${options.slug}`;
  const heroBlock = options.heroImageUrl
    ? `<p style="margin:0 0 16px;"><img src="${options.siteOrigin}${options.heroImageUrl.startsWith("/") ? options.heroImageUrl : `/${options.heroImageUrl}`}" alt="" width="100%" style="max-width:100%;border-radius:8px;display:block;" /></p>`
    : "";

  let sent = 0;
  for (const sub of subs) {
    const unsubscribeUrl = buildMailingUnsubscribeUrl(options.siteOrigin, sub.id);
    const bodyHtml = `
${heroBlock}
<p>${escape(options.excerpt)}</p>
<p style="margin-top:20px;"><a href="${postUrl}" style="display:inline-block;background:#064722;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">Read article</a></p>
<p style="margin-top:20px;font-size:13px;"><a href="${unsubscribeUrl}" style="color:#064722;">Unsubscribe</a></p>`;

    const html = brandedEmailHtml({
      siteName: options.siteName,
      heading: "New Post Alert",
      preheader: options.title,
      bodyHtml: `<p style="font-weight:600;color:#064722;">${escape(options.title)}</p>${bodyHtml}`,
      footerExtra: `${escapeHtmlSite(options.siteName)} — new post notification.`,
    });

    const res = await sendBrandedEmail(
      sub.email,
      `New Post Alert: ${options.title}`,
      html,
      `${options.title}\n\n${options.excerpt}\n\n${postUrl}`,
    );
    if (res.sent) sent += 1;
  }
  return { sent };
}

function escape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeHtmlSite(value: string): string {
  return escape(value);
}