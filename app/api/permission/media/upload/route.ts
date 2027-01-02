import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { storeImageUpload } from "@/lib/media-store";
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
  const alt = String(form.get("alt") ?? "").slice(0, 500) || file.name;
  const cropFeatured = form.get("cropFeatured") === "1" || form.get("featured") === "1";

  try {
    const item = await storeImageUpload(file, alt, user.id, { cropFeatured });
    return NextResponse.json({ item });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed";
    const status = message.includes("too large") ? 413 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}