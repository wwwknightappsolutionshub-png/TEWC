import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getClientIpFromRequest, hashIp } from "@/lib/client-ip";
import { isAuthLocked, recordAuthFailure } from "@/lib/security/lockout-db";

export async function POST(request: Request) {
  const ipKey = hashIp(getClientIpFromRequest(request));
  if (await isAuthLocked(ipKey, "revalidate_auth", 10)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    await recordAuthFailure(ipKey, "revalidate_auth", 10, 12 * 60 * 60);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as { paths?: string[]; tags?: string[] };
  for (const tag of body.tags ?? []) revalidateTag(tag);
  for (const path of body.paths ?? []) revalidatePath(path);
  return NextResponse.json({ ok: true });
}