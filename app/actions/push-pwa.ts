"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { siteSettings } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { broadcastPushNotification } from "@/lib/push/send";
import { getVapidConfig } from "@/lib/push/vapid";
import { normalizePushDeepLink } from "@/lib/security/safe-push-url";

export async function updatePwaPushSettingsAction(
  formData: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { error: "Admin only." };

  const pwaEnabled = formData.get("pwaEnabled") === "on";
  const pushEnabled = formData.get("pushNotificationsEnabled") === "on";
  const shortName = String(formData.get("pwaShortName") ?? "").trim().slice(0, 32);
  const description = String(formData.get("pwaDescription") ?? "").trim().slice(0, 500);
  const prompt = String(formData.get("pushPromptMessage") ?? "").trim().slice(0, 280);
  const installEnabled = formData.get("pwaInstallPromptEnabled") === "on";
  const installMessage = String(formData.get("pwaInstallPromptMessage") ?? "")
    .trim()
    .slice(0, 400);

  await db
    .update(siteSettings)
    .set({
      pwaEnabled,
      pushNotificationsEnabled: pushEnabled && pwaEnabled,
      pwaShortName: shortName.length > 0 ? shortName : null,
      pwaDescription: description.length > 0 ? description : null,
      pushPromptMessage: prompt.length > 0 ? prompt : null,
      pwaInstallPromptEnabled: installEnabled,
      pwaInstallPromptMessage: installMessage.length > 0 ? installMessage : null,
    })
    .where(eq(siteSettings.id, 1));

  revalidatePath("/", "layout");
  revalidatePath("/permission/push");
  return { ok: true };
}

export type SendPushFormState = {
  ok: boolean;
  message: string;
};

export async function sendPushFromCmsAction(
  _prev: SendPushFormState,
  formData: FormData,
): Promise<SendPushFormState> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return { ok: false, message: "Admin only." };
  }
  if (!getVapidConfig()) {
    return {
      ok: false,
      message: "Add VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT to the server environment.",
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const urlRaw = String(formData.get("url") ?? "").trim() || "/insights";

  if (!title || !body) {
    return { ok: false, message: "Title and message are required." };
  }

  const urlResult = await normalizePushDeepLink(urlRaw);
  if (typeof urlResult !== "string") {
    return { ok: false, message: urlResult.error };
  }

  const result = await broadcastPushNotification({ title, body, url: urlResult });
  if (result.errors[0] && result.sent === 0) {
    return { ok: false, message: result.errors[0] };
  }

  const parts = [`Sent to ${result.sent} subscriber${result.sent === 1 ? "" : "s"}.`];
  if (result.removed > 0) parts.push(`Removed ${result.removed} expired.`);
  if (result.failed > 0) parts.push(`${result.failed} failed.`);

  return { ok: true, message: parts.join(" ") };
}