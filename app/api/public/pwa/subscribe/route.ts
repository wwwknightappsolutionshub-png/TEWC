import { NextResponse } from "next/server";
import { getClientIpFromRequest } from "@/lib/client-ip";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/settings";
import { getVapidConfig } from "@/lib/push/vapid";
import { subscriptionFromClientJson } from "@/lib/push/send";
import { upsertPushSubscription } from "@/lib/push/subscriptions";
import { withDb } from "@/lib/api-error";
import { isCrossSiteBrowserPost } from "@/lib/security/sec-fetch";

export async function POST(request: Request) {
  return withDb(async () => {
    if (isCrossSiteBrowserPost(request)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const s = await getSiteSettings();
    if (!s.pwaEnabled || !s.pushNotificationsEnabled || !getVapidConfig()) {
      return NextResponse.json({ error: "Push not available" }, { status: 403 });
    }

    const ip = getClientIpFromRequest(request);
    const burst = await enforceRateLimit(ip, "pwa_subscribe_burst", 3, 60);
    if (!burst.ok) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(burst.retryAfterSec) } },
      );
    }
    const limited = await enforceRateLimit(ip, "pwa_subscribe", 15, 3600);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
      );
    }

    const json = await request.json().catch(() => null);
    const sub = subscriptionFromClientJson(json);
    if (!sub) {
      return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
    }

    const ua = request.headers.get("user-agent");
    await upsertPushSubscription(sub, ua?.slice(0, 500) ?? null);
    return NextResponse.json({ ok: true });
  });
}