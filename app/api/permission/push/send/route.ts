import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { broadcastPushNotification } from "@/lib/push/send";
import { getVapidConfig } from "@/lib/push/vapid";
import { withDb } from "@/lib/api-error";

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

    let url = parsed.data.url?.trim() || "/insights";
    if (url.startsWith("/")) {
      /* relative OK */
    } else {
      try {
        const u = new URL(url);
        if (u.protocol !== "http:" && u.protocol !== "https:") {
          return NextResponse.json({ error: "Invalid url" }, { status: 400 });
        }
      } catch {
        return NextResponse.json({ error: "Invalid url" }, { status: 400 });
      }
    }

    const result = await broadcastPushNotification({
      title: parsed.data.title,
      body: parsed.data.body,
      url,
    });
    return NextResponse.json(result);
  });
}