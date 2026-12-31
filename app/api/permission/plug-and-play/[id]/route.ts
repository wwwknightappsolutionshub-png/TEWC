import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { plugPlayItems } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { getPlugAndPlayById } from "@/lib/plug-and-play";
import { withDb } from "@/lib/api-error";
import { revalidatePath, revalidateTag } from "next/cache";

const patchSchema = z.object({
  title: z.string().trim().min(1).max(500).optional(),
  subtitle: z.string().trim().max(200).nullable().optional(),
  audioUrl: z.string().url().optional(),
  youtubeUrl: z.string().max(500).nullable().optional(),
  thumbnailUrl: z.string().max(2000).nullable().optional(),
  coverTheme: z.string().max(32).nullable().optional(),
  postId: z.string().uuid().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
});

type RouteCtx = { params: Promise<{ id: string }> };

function revalidate() {
  revalidatePath("/insights");
  revalidatePath("/permission/plug-and-play");
  revalidateTag("plug-and-play");
}

export async function GET(_request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await ctx.params;
    const item = await getPlugAndPlayById(id);
    if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ item });
  });
}

export async function PATCH(request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { id } = await ctx.params;
    const body = patchSchema.safeParse(await request.json());
    if (!body.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    const existing = await getPlugAndPlayById(id);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const d = body.data;
  await db
    .update(plugPlayItems)
    .set({
      ...(d.title !== undefined ? { title: d.title } : {}),
      ...(d.subtitle !== undefined ? { subtitle: d.subtitle } : {}),
      ...(d.audioUrl !== undefined ? { audioUrl: d.audioUrl } : {}),
      ...(d.youtubeUrl !== undefined ? { youtubeUrl: d.youtubeUrl } : {}),
      ...(d.thumbnailUrl !== undefined ? { thumbnailUrl: d.thumbnailUrl } : {}),
      ...(d.coverTheme !== undefined ? { coverTheme: d.coverTheme } : {}),
      ...(d.postId !== undefined ? { postId: d.postId } : {}),
      ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
      ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
      updatedAt: new Date(),
    })
    .where(eq(plugPlayItems.id, id));
    revalidate();
    const item = await getPlugAndPlayById(id);
    return NextResponse.json({ item });
  });
}

export async function DELETE(_request: Request, ctx: RouteCtx) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { id } = await ctx.params;
    await db.delete(plugPlayItems).where(eq(plugPlayItems.id, id));
    revalidate();
    return NextResponse.json({ ok: true });
  });
}