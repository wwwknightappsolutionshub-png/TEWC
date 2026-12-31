import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { plugPlayItems } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { listPlugAndPlayForAdmin } from "@/lib/plug-and-play";
import { withDb } from "@/lib/api-error";
import { revalidatePath, revalidateTag } from "next/cache";

const createSchema = z.object({
  title: z.string().trim().min(1).max(500),
  subtitle: z.string().trim().max(200).optional(),
  audioUrl: z.string().url(),
  youtubeUrl: z.string().max(500).optional(),
  thumbnailUrl: z.string().max(2000).optional(),
  coverTheme: z.string().max(32).optional(),
  postId: z.string().uuid().optional(),
  sortOrder: z.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
});

export async function GET() {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const items = await listPlugAndPlayForAdmin();
    return NextResponse.json({ items });
  });
}

export async function POST(request: Request) {
  return withDb(async () => {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = createSchema.safeParse(await request.json());
    if (!body.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    const now = new Date();
    const [row] = await db
      .insert(plugPlayItems)
      .values({
        title: body.data.title,
        subtitle: body.data.subtitle ?? null,
        audioUrl: body.data.audioUrl,
        youtubeUrl: body.data.youtubeUrl ?? null,
        thumbnailUrl: body.data.thumbnailUrl ?? null,
        coverTheme: body.data.coverTheme ?? null,
        postId: body.data.postId ?? null,
        sortOrder: body.data.sortOrder ?? 0,
        isPublished: body.data.isPublished ?? true,
        updatedAt: now,
      })
      .returning();
    revalidatePath("/insights");
    revalidateTag("plug-and-play");
    return NextResponse.json({ item: row }, { status: 201 });
  });
}