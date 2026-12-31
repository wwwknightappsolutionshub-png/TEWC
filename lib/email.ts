type SendResult = { sent: boolean; reason?: string };

export async function sendTransactionalEmail(
  to: string,
  subject: string,
  text: string,
): Promise<SendResult> {
  const from = process.env.EMAIL_FROM ?? "noreply@tewc.local";
  const apiKey = process.env.RESEND_API_KEY;

  if (apiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from, to, subject, text }),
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

  if (process.env.NODE_ENV !== "production") {
    console.log("[email:dev]", { to, subject, text });
    return { sent: true, reason: "logged_dev" };
  }

  console.warn("[email] RESEND_API_KEY not set; skipping send to", to);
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