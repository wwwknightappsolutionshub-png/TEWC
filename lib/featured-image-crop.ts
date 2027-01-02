import { readFile, writeFile } from "fs/promises";
import sharp from "sharp";
import { resolveUploadFilePath } from "@/lib/uploads-dir";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";

export const FEATURED_WIDTH = 900;
export const FEATURED_HEIGHT = 750;
/** ~4096×4096 cap to limit Sharp decompress CPU/memory on uploads. */
export const SHARP_MAX_INPUT_PIXELS = 16_777_216;

/** Cover-crop image bytes to exactly 900×750 (JPEG). */
export async function cropCoverToFeaturedDimensions(input: Buffer): Promise<Buffer> {
  return sharp(input, { limitInputPixels: SHARP_MAX_INPUT_PIXELS })
    .rotate()
    .resize(FEATURED_WIDTH, FEATURED_HEIGHT, { fit: "cover", position: "centre" })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}

/** When a post is featured, normalize its featured media file to 900×750. */
export async function ensureFeaturedMediaDimensions(mediaId: string): Promise<void> {
  const row = await db.select().from(media).where(eq(media.id, mediaId)).limit(1);
  const item = row[0];
  if (!item || !item.mimeType.startsWith("image/")) return;

  const filePath = resolveUploadFilePath(item.storageKey);
  const raw = await readFile(filePath);
  const cropped = await cropCoverToFeaturedDimensions(raw);
  await writeFile(filePath, cropped);

  await db
    .update(media)
    .set({
      mimeType: "image/jpeg",
      byteSize: cropped.length,
      width: FEATURED_WIDTH,
      height: FEATURED_HEIGHT,
    })
    .where(eq(media.id, mediaId));
}