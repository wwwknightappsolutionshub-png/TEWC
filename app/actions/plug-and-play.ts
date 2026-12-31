"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { plugPlayItems } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { persistSortOrder } from "@/lib/sort-order";
import { revalidatePath, revalidateTag, unstable_expireTag } from "next/cache";

const reorderSchema = z.array(z.string().uuid()).min(1).max(500);

const itemSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(500),
  subtitle: z.string().trim().max(200).optional().or(z.literal("")),
  audioUrl: z.string().trim().url().max(2000),
  youtubeUrl: z.string().trim().max(500).optional().or(z.literal("")),
  thumbnailUrl: z.string().trim().max(2000).optional().or(z.literal("")),
  coverTheme: z.string().trim().max(32).optional().or(z.literal("")),
  postId: z.string().uuid().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  isPublished: z.literal("true").optional(),
});

function parseForm(formData: FormData) {
  return itemSchema.safeParse({
    id: formData.get("id") || undefined,
    title: formData.get("title"),
    subtitle: formData.get("subtitle") || "",
    audioUrl: formData.get("audioUrl"),
    youtubeUrl: formData.get("youtubeUrl") || "",
    thumbnailUrl: formData.get("thumbnailUrl") || "",
    coverTheme: formData.get("coverTheme") || "",
    postId: formData.get("postId") || "",
    sortOrder: formData.get("sortOrder") ?? 0,
    isPublished:
      formData.get("isPublished") === "true" ? "true" : undefined,
  });
}

function revalidatePlugAndPlay() {
  unstable_expireTag("plug-and-play");
  revalidateTag("plug-and-play");
  revalidatePath("/insights", "page");
  revalidatePath("/permission/plug-and-play");
}

export async function savePlugAndPlayAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };
  const parsed = parseForm(formData);
  if (!parsed.success) return { error: "Invalid fields" };

  const data = parsed.data;
  const now = new Date();
  const values = {
    title: data.title,
    subtitle: data.subtitle?.trim() || null,
    audioUrl: data.audioUrl,
    youtubeUrl: data.youtubeUrl?.trim() || null,
    thumbnailUrl: data.thumbnailUrl?.trim() || null,
    coverTheme: data.coverTheme?.trim() || null,
    postId: data.postId && data.postId.length > 0 ? data.postId : null,
    sortOrder: data.sortOrder ?? 0,
    isPublished: data.isPublished === "true",
    updatedAt: now,
  };

  if (data.id) {
    await db.update(plugPlayItems).set(values).where(eq(plugPlayItems.id, data.id));
    revalidatePlugAndPlay();
    return { id: data.id };
  }

  const [row] = await db.insert(plugPlayItems).values(values).returning({ id: plugPlayItems.id });
  revalidatePlugAndPlay();
  return { id: row!.id };
}

export async function savePlugAndPlayAndRedirectAction(formData: FormData) {
  await savePlugAndPlayAction(formData);
  redirect("/permission/plug-and-play");
}

export async function deletePlugAndPlayAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { error: "Admin only." };
  await db.delete(plugPlayItems).where(eq(plugPlayItems.id, id));
  revalidatePlugAndPlay();
  return { ok: true };
}

export async function reorderPlugAndPlayAction(
  orderedIds: string[],
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Unauthorized" };
  const parsed = reorderSchema.safeParse(orderedIds);
  if (!parsed.success) return { error: "Invalid order." };
  const res = await persistSortOrder(plugPlayItems, parsed.data);
  if (res.error) return { error: res.error };
  revalidatePlugAndPlay();
  return { ok: true };
}

export async function togglePlugAndPlayPublishedAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Sign in to manage Plug & Play." };
  const row = await db.select().from(plugPlayItems).where(eq(plugPlayItems.id, id)).limit(1);
  if (!row[0]) return { error: "Item not found." };
  await db
    .update(plugPlayItems)
    .set({ isPublished: !row[0].isPublished, updatedAt: new Date() })
    .where(eq(plugPlayItems.id, id));
  revalidatePlugAndPlay();
  return { ok: true };
}