import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/settings";
import { getVapidConfig } from "@/lib/push/vapid";

export async function GET() {
  const s = await getSiteSettings();
  if (!s.pwaEnabled || !s.pushNotificationsEnabled) {
    return NextResponse.json({ error: "Disabled" }, { status: 404 });
  }
  const vapid = getVapidConfig();
  if (!vapid) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  return NextResponse.json({ publicKey: vapid.publicKey });
}