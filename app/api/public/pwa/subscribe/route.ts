import { NextResponse } from "next/server";
import { getClientIpFromRequest } from "@/lib/client-ip";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/settings";
import { getVapidConfig } from "@/lib/push/vapid";
import { subscriptionFromClientJson } from "@/lib/push/send";
import { upsertPushSubscription } from "@/lib/push/subscriptions";
import { withDb } from "@/lib/api-error";

export async function POST(request: Request) {
  return withDb(async () => {
    const s = await getSiteSettings();
    if (!s.pwaEnabled || !s.pushNotificationsEnabled || !getVapidConfig()) {
      return NextResponse.json({ error: "Push not available" }, { status: 403 });
    }

    const ip = getClientIpFromRequest(request);
    const limited = await enforceRateLimit(ip, "pwa_subscribe", 20, 3600);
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