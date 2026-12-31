import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";
import { isAllowedImageMime, safeUploadFilename } from "@/lib/media-upload";

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export async function storeImageUpload(
  file: File,
  alt: string,
  uploadedBy: string,
): Promise<{ id: string; url: string; alt: string | null }> {
  const mime = (file.type || "application/octet-stream").toLowerCase();
  if (!isAllowedImageMime(mime)) {
    throw new Error("Unsupported image type");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > IMAGE_MAX_BYTES) {
    throw new Error("File too large (max 5MB)");
  }
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const key = `${Date.now()}-${safeUploadFilename(file.name)}`;
  await writeFile(path.join(dir, key), bytes);
  const url = `/uploads/${key}`;
  const [row] = await db
    .insert(media)
    .values({
      storageKey: key,
      url,
      mimeType: mime,
      byteSize: bytes.length,
      alt: alt.slice(0, 500),
      uploadedBy,
    })
    .returning({ id: media.id, url: media.url, alt: media.alt });
  return row;
}