import { NextResponse } from "next/server";
import { revalidatePlugAndPlay } from "@/lib/revalidate-insights";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { persistSortOrder } from "@/lib/sort-order";
import { plugPlayItems } from "@/drizzle/schema";
import { withDb } from "@/lib/api-error";

const bodySchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1).max(500),
});

export async function POST(request: Request) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const json = await request.json().catch(() => null);
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }
    const res = await persistSortOrder(plugPlayItems, parsed.data.orderedIds);
    if (res.error) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    revalidatePlugAndPlay();
    return NextResponse.json({ ok: true });
  });
}