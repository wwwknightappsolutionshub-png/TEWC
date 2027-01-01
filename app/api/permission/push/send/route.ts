import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { broadcastPushNotification } from "@/lib/push/send";
import { getVapidConfig } from "@/lib/push/vapid";
import { withDb } from "@/lib/api-error";
import { normalizePushDeepLink } from "@/lib/security/safe-push-url";

const bodySchema = z.object({
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(500),
  url: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!getVapidConfig()) {
      return NextResponse.json({ error: "VAPID keys not configured" }, { status: 503 });
    }

    const json = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    const urlResult = await normalizePushDeepLink(parsed.data.url ?? "/insights");
    if (typeof urlResult !== "string") {
      return NextResponse.json({ error: urlResult.error }, { status: 400 });
    }

    const result = await broadcastPushNotification({
      title: parsed.data.title,
      body: parsed.data.body,
      url: urlResult,
    });
    return NextResponse.json(result);
  });
}