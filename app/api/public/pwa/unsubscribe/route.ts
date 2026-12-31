import { NextResponse } from "next/server";
import { getClientIpFromRequest } from "@/lib/client-ip";
import { enforceRateLimit } from "@/lib/rate-limit";
import { deletePushSubscription } from "@/lib/push/subscriptions";
import { withDb } from "@/lib/api-error";

export async function POST(request: Request) {
  return withDb(async () => {
    const ip = getClientIpFromRequest(request);
    const limited = await enforceRateLimit(ip, "pwa_unsubscribe", 40, 3600);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
      );
    }

    const json = (await request.json().catch(() => null)) as { endpoint?: string } | null;
    const endpoint = json?.endpoint?.trim();
    if (!endpoint || !endpoint.startsWith("https://")) {
      return NextResponse.json({ error: "Invalid endpoint" }, { status: 400 });
    }
    await deletePushSubscription(endpoint);
    return NextResponse.json({ ok: true });
  });
}