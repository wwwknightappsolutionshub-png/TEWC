import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { setCategoryPublished } from "@/lib/categories-mutate";
import { withDb } from "@/lib/api-error";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(_request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await ctx.params;
    const result = await setCategoryPublished(id, false);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({ ok: true, slug: result.slug, isPublished: false });
  });
}