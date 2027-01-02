"use server";

import { unlink } from "fs/promises";
import { eq } from "drizzle-orm";
import { resolveUploadFilePath } from "@/lib/uploads-dir";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { detachMediaReferences, isPgForeignKeyViolation } from "@/lib/media-detach";
import { revalidateInsights } from "@/lib/revalidate-insights";

export async function deleteMediaAction(
  id: string,
  _formData?: FormData,
): Promise<{ ok: true } | { error: string }> {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") return { error: "Admin only." };
    const row = await db.select().from(media).where(eq(media.id, id)).limit(1);
    const item = row[0];
    if (!item) return { error: "File not found." };

    await detachMediaReferences(id);
    try {
      await db.delete(media).where(eq(media.id, id));
    } catch (e) {
      if (isPgForeignKeyViolation(e)) {
        return {
          error:
            "This file is still linked elsewhere. Remove it from posts or settings, then try again.",
        };
      }
      throw e;
    }

    try {
      await unlink(resolveUploadFilePath(item.storageKey));
    } catch {
      /* missing file on disk */
    }

    revalidateInsights();
    revalidatePath("/permission/media");
    revalidatePath("/permission/posts");
    return { ok: true };
  } catch (e) {
    console.error("[media] delete failed", e);
    return { error: "Could not delete this file. Try again or check server logs." };
  }
}