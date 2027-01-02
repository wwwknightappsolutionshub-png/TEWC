import { writeFile, mkdir } from "fs/promises";
import { NextResponse } from "next/server";
import path from "path";
import { resolveUploadsDirectory } from "@/lib/uploads-dir";
import { db } from "@/lib/db";
import { media } from "@/drizzle/schema";
import { getSessionUser } from "@/lib/auth";
import { rotatedStorageName, sniffAudioMime } from "@/lib/file-sniff";
import { isAllowedAudioMime } from "@/lib/media-upload";
import { enforcePermissionUploadRate } from "@/lib/security/upload-rate";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const uploadLimit = await enforcePermissionUploadRate(request);
  if (uploadLimit) return uploadLimit;

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }
  const alt = String(form.get("alt") ?? "").slice(0, 500);
  const bytes = Buffer.from(await file.arrayBuffer());
  const maxBytes = 50 * 1024 * 1024;
  if (bytes.length > maxBytes) {
    return NextResponse.json({ error: "File too large (max 50MB)" }, { status: 400 });
  }
  const sniffed = sniffAudioMime(bytes);
  const declared = (file.type || "").toLowerCase();
  const mime = sniffed ?? (isAllowedAudioMime(declared) ? declared : null);
  if (!mime || !isAllowedAudioMime(mime)) {
    return NextResponse.json({ error: "Unsupported or unrecognized audio content" }, { status: 400 });
  }
  const dir = resolveUploadsDirectory();
  await mkdir(dir, { recursive: true });
  const key = `audio-${rotatedStorageName(mime)}`;
  const full = path.join(dir, key);
  await writeFile(full, bytes);
  const url = `/uploads/${key}`;
  const [row] = await db
    .insert(media)
    .values({
      storageKey: key,
      url,
      mimeType: mime,
      byteSize: bytes.length,
      alt,
      uploadedBy: user.id,
    })
    .returning({ id: media.id, url: media.url, alt: media.alt, mimeType: media.mimeType });
  return NextResponse.json({ item: row });
}