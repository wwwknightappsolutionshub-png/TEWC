import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { plugPlayItems } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { getPlugAndPlayById } from "@/lib/plug-and-play";
import { withDb } from "@/lib/api-error";
import { revalidatePlugAndPlay } from "@/lib/revalidate-insights";
import {
  sanitizePlugPlayAudioUrl,
  sanitizePlugPlayThumbnailUrl,
  sanitizePlugPlayYoutubeUrl,
} from "@/lib/plug-and-play-urls";

const patchSchema = z.object({
  title: z.string().trim().min(1).max(500).optional(),
  subtitle: z.string().trim().max(200).nullable().optional(),
  audioUrl: z.string().min(1).max(2000).optional(),
  youtubeUrl: z.string().max(500).nullable().optional(),
  thumbnailUrl: z.string().max(2000).nullable().optional(),
  coverTheme: z.string().max(32).nullable().optional(),
  postId: z.string().uuid().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
});

type RouteCtx = { params: Promise<{ id: string }> };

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
    let audioUrl: string | undefined;
    if (d.audioUrl !== undefined) {
      const safe = sanitizePlugPlayAudioUrl(d.audioUrl);
      if (!safe) return NextResponse.json({ error: "Invalid audio URL" }, { status: 400 });
      audioUrl = safe;
    }
    const youtubeUrl =
      d.youtubeUrl === undefined
        ? undefined
        : d.youtubeUrl === null
          ? null
          : sanitizePlugPlayYoutubeUrl(d.youtubeUrl);
    if (d.youtubeUrl && youtubeUrl === null) {
      return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
    }
    const thumbnailUrl =
      d.thumbnailUrl === undefined
        ? undefined
        : d.thumbnailUrl === null
          ? null
          : sanitizePlugPlayThumbnailUrl(d.thumbnailUrl);
    if (d.thumbnailUrl && thumbnailUrl === null) {
      return NextResponse.json({ error: "Invalid thumbnail URL" }, { status: 400 });
    }
    await db
    .update(plugPlayItems)
    .set({
      ...(d.title !== undefined ? { title: d.title } : {}),
      ...(d.subtitle !== undefined ? { subtitle: d.subtitle } : {}),
      ...(audioUrl !== undefined ? { audioUrl } : {}),
      ...(youtubeUrl !== undefined ? { youtubeUrl } : {}),
      ...(thumbnailUrl !== undefined ? { thumbnailUrl } : {}),
      ...(d.coverTheme !== undefined ? { coverTheme: d.coverTheme } : {}),
      ...(d.postId !== undefined ? { postId: d.postId } : {}),
      ...(d.sortOrder !== undefined ? { sortOrder: d.sortOrder } : {}),
      ...(d.isPublished !== undefined ? { isPublished: d.isPublished } : {}),
      updatedAt: new Date(),
    })
    .where(eq(plugPlayItems.id, id));
    revalidatePlugAndPlay();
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
    revalidatePlugAndPlay();
    return NextResponse.json({ ok: true });
  });
}