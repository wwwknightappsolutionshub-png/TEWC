import nodemailer from "nodemailer";

type SendResult = { sent: boolean; reason?: string };

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

function defaultFrom(): string {
  return process.env.EMAIL_FROM ?? "tewclive@moneywisdomjournal.com";
}

async function sendViaSmtp(
  to: string,
  subject: string,
  text: string,
  html?: string,
): Promise<SendResult> {
  const port = Number(process.env.SMTP_PORT ?? "587");
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  try {
    await transport.sendMail({
      from: defaultFrom(),
      to,
      subject,
      text,
      html: html ?? text,
    });
    return { sent: true };
  } catch (e) {
    console.error("[email] SMTP error", e);
    return { sent: false, reason: "smtp_error" };
  }
}

async function sendViaResend(
  to: string,
  subject: string,
  text: string,
  html?: string,
): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = defaultFrom();
  if (!apiKey) return { sent: false, reason: "not_configured" };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        text,
        ...(html ? { html } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("[email] Resend failed", res.status, body);
      return { sent: false, reason: "provider_error" };
    }
    return { sent: true };
  } catch (e) {
    console.error("[email] Resend error", e);
    return { sent: false, reason: "provider_error" };
  }
}

export async function sendTransactionalEmail(
  to: string,
  subject: string,
  text: string,
): Promise<SendResult> {
  if (smtpConfigured()) return sendViaSmtp(to, subject, text);
  if (process.env.RESEND_API_KEY) return sendViaResend(to, subject, text);
  if (process.env.NODE_ENV !== "production") {
    console.log("[email:dev]", { to, subject, text });
    return { sent: true, reason: "logged_dev" };
  }
  console.warn("[email] SMTP/Resend not configured; skipping send to", to);
  return { sent: false, reason: "not_configured" };
}

export async function sendBrandedEmail(
  to: string,
  subject: string,
  html: string,
  text: string,
): Promise<SendResult> {
  if (smtpConfigured()) return sendViaSmtp(to, subject, text, html);
  if (process.env.RESEND_API_KEY) return sendViaResend(to, subject, text, html);
  if (process.env.NODE_ENV !== "production") {
    console.log("[email:dev:html]", { to, subject });
    return { sent: true, reason: "logged_dev" };
  }
  return { sent: false, reason: "not_configured" };
}

export async function notifyModeratorsNewComment(postTitle: string, authorName: string) {
  const to = process.env.MODERATOR_EMAIL;
  if (!to) return;
  await sendTransactionalEmail(
    to,
    `[TEWC] New comment pending on “${postTitle}”`,
    `${authorName} left a comment awaiting moderation.\n\nReview: ${process.env.SITE_URL ?? "http://localhost:3000"}/permission/comments`,
  );
}

export async function notifyModeratorsNewMailingSubscriber(
  subscriberName: string,
  subscriberEmail: string,
) {
  const to = process.env.MODERATOR_EMAIL?.trim();
  if (!to) return { sent: false as const, reason: "no_moderator" as const };
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const name = subscriberName.replace(/[\r\n]+/g, " ").trim().slice(0, 120);
  const email = subscriberEmail.replace(/[\r\n]+/g, "").trim().slice(0, 255);
  return sendTransactionalEmail(
    to,
    `[TEWC] New mailing list signup`,
    `${name} (${email}) joined the mailing list.\n\nAdmin list: ${site}/permission/mailing-list`,
  );
}

export async function notifyVisitorCommentApproved(
  to: string,
  postTitle: string,
  postUrl: string,
) {
  await sendTransactionalEmail(
    to,
    `Your comment on “${postTitle}” is live`,
    `Thanks for joining the discussion. Your comment is now published:\n\n${postUrl}#comments`,
  );
}