import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";
import { rotatedStorageName, sniffImageMime } from "@/lib/file-sniff";
import {
  cropCoverToFeaturedDimensions,
  FEATURED_HEIGHT,
  FEATURED_WIDTH,
} from "@/lib/featured-image-crop";
import { resolveUploadsDirectory } from "@/lib/uploads-dir";

const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export async function storeImageUpload(
  file: File,
  alt: string,
  uploadedBy: string,
  options?: { cropFeatured?: boolean },
): Promise<{ id: string; url: string; alt: string | null }> {
  let bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > IMAGE_MAX_BYTES) {
    throw new Error("File too large (max 5MB)");
  }
  const mime = sniffImageMime(bytes);
  if (!mime) {
    throw new Error("Unsupported or unrecognized image content");
  }
  let outMime = mime;
  if (options?.cropFeatured) {
    bytes = Buffer.from(await cropCoverToFeaturedDimensions(bytes));
    outMime = "image/jpeg";
  }
  const dir = resolveUploadsDirectory();
  await mkdir(dir, { recursive: true });
  const key = rotatedStorageName(outMime);
  await writeFile(path.join(dir, key), bytes);
  const url = `/uploads/${key}`;
  const [row] = await db
    .insert(media)
    .values({
      storageKey: key,
      url,
      mimeType: outMime,
      byteSize: bytes.length,
      width: options?.cropFeatured ? FEATURED_WIDTH : null,
      height: options?.cropFeatured ? FEATURED_HEIGHT : null,
      alt: alt.slice(0, 500),
      uploadedBy,
    })
    .returning({ id: media.id, url: media.url, alt: media.alt });
  return row;
}