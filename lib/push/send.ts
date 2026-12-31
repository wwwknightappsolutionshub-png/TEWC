import webpush from "web-push";
import { getVapidConfig } from "@/lib/push/vapid";
import {
  deletePushSubscription,
  listPushSubscriptions,
  type PushSubscriptionKeys,
} from "@/lib/push/subscriptions";

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

export type PushSendResult = {
  sent: number;
  failed: number;
  removed: number;
  errors: string[];
};

function configureWebPush(): boolean {
  const vapid = getVapidConfig();
  if (!vapid) return false;
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  return true;
}

export async function broadcastPushNotification(payload: PushPayload): Promise<PushSendResult> {
  if (!configureWebPush()) {
    return { sent: 0, failed: 0, removed: 0, errors: ["Web Push is not configured (VAPID keys)."] };
  }

  const subs = await listPushSubscriptions();
  if (subs.length === 0) {
    return { sent: 0, failed: 0, removed: 0, errors: [] };
  }

  const body = JSON.stringify({
    title: payload.title.slice(0, 120),
    body: payload.body.slice(0, 500),
    url: payload.url?.slice(0, 500) || "/insights",
  });

  let sent = 0;
  let failed = 0;
  let removed = 0;
  const errors: string[] = [];

  await Promise.all(
    subs.map(async (row) => {
      const subscription: webpush.PushSubscription = {
        endpoint: row.endpoint,
        keys: { p256dh: row.p256dh, auth: row.auth },
      };
      try {
        await webpush.sendNotification(subscription, body, { TTL: 60 * 60 * 24 });
        sent += 1;
      } catch (e) {
        failed += 1;
        const status = e && typeof e === "object" && "statusCode" in e ? Number(e.statusCode) : 0;
        if (status === 404 || status === 410) {
          await deletePushSubscription(row.endpoint);
          removed += 1;
        } else {
          const msg = e instanceof Error ? e.message : String(e);
          if (errors.length < 5) errors.push(msg);
        }
      }
    }),
  );

  return { sent, failed, removed, errors };
}

export function subscriptionFromClientJson(json: unknown): PushSubscriptionKeys | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  if (typeof o.endpoint !== "string" || !o.endpoint.startsWith("https://")) return null;
  const keys = o.keys;
  if (!keys || typeof keys !== "object") return null;
  const k = keys as Record<string, unknown>;
  if (typeof k.p256dh !== "string" || typeof k.auth !== "string") return null;
  return { endpoint: o.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } };
}