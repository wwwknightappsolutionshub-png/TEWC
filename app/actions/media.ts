"use server";

import { unlink } from "fs/promises";
import { eq } from "drizzle-orm";
import { resolveUploadFilePath } from "@/lib/uploads-dir";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";

export async function deleteMediaAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return { error: "Admin only." };
  const row = await db.select().from(media).where(eq(media.id, id)).limit(1);
  const item = row[0];
  if (!item) return { error: "File not found." };
  await db.delete(media).where(eq(media.id, id));
  try {
    await unlink(resolveUploadFilePath(item.storageKey));
  } catch {
    /* missing file */
  }
  revalidatePath("/permission/media");
  return { ok: true };
}