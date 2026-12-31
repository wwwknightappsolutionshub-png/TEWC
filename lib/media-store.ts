import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";
import { rotatedStorageName, sniffImageMime } from "@/lib/file-sniff";

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export async function storeImageUpload(
  file: File,
  alt: string,
  uploadedBy: string,
): Promise<{ id: string; url: string; alt: string | null }> {
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > IMAGE_MAX_BYTES) {
    throw new Error("File too large (max 5MB)");
  }
  const mime = sniffImageMime(bytes);
  if (!mime) {
    throw new Error("Unsupported or unrecognized image content");
  }
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const key = rotatedStorageName(mime);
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