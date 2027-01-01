import { NextResponse } from "next/server";
import { publishDueScheduledPosts } from "@/lib/scheduled";
import { getClientIpFromRequest, hashIp } from "@/lib/client-ip";
import { bearerTokenMatches } from "@/lib/security/bearer-auth";
import { isAuthLocked, recordAuthFailure } from "@/lib/security/lockout-db";

export async function POST(request: Request) {
  const ipKey = hashIp(getClientIpFromRequest(request));
  if (await isAuthLocked(ipKey, "cron_auth", 10)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (!bearerTokenMatches(request.headers.get("authorization"), secret)) {
    await recordAuthFailure(ipKey, "cron_auth", 10, 12 * 60 * 60);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const count = await publishDueScheduledPosts();
  return NextResponse.json({ published: count });
}