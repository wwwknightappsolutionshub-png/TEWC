import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIpFromRequest, hashIp } from "@/lib/client-ip";
import { bearerTokenMatches } from "@/lib/security/bearer-auth";
import { isAuthLocked, recordAuthFailure } from "@/lib/security/lockout-db";
import {
  filterRevalidatePaths,
  filterRevalidateTags,
} from "@/lib/security/revalidate-targets";

export async function POST(request: Request) {
  const ipKey = hashIp(getClientIpFromRequest(request));
  if (await isAuthLocked(ipKey, "revalidate_auth", 10)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  if (!bearerTokenMatches(request.headers.get("authorization"), secret)) {
    await recordAuthFailure(ipKey, "revalidate_auth", 10, 12 * 60 * 60);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { paths?: string[]; tags?: string[] };
  for (const tag of filterRevalidateTags(body.tags)) revalidateTag(tag);
  for (const path of filterRevalidatePaths(body.paths)) revalidatePath(path);
  return NextResponse.json({ ok: true });
}