import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { storeImageUpload } from "@/lib/media-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }
  const alt = String(form.get("alt") ?? "").slice(0, 500);
  try {
    await storeImageUpload(file, alt, user.id);
    return NextResponse.redirect(new URL("/permission/media", request.url));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed";
    if (message.includes("type")) {
      return NextResponse.redirect(new URL("/permission/media?error=type", request.url));
    }
    if (message.includes("large")) {
      return NextResponse.redirect(new URL("/permission/media?error=size", request.url));
    }
    return NextResponse.redirect(new URL("/permission/media?error=type", request.url));
  }
}