import { NextResponse } from "next/server";
import { publishDueScheduledPosts } from "@/lib/scheduled";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const count = await publishDueScheduledPosts();
  return NextResponse.json({ published: count });
}