import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json()) as { paths?: string[]; tags?: string[] };
  for (const tag of body.tags ?? []) revalidateTag(tag);
  for (const path of body.paths ?? []) revalidatePath(path);
  return NextResponse.json({ ok: true });
}