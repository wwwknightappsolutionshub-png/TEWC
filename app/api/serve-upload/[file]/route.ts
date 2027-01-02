import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { isSafeUploadFilename, mimeFromUploadFilename } from "@/lib/upload-mime";
import { resolveUploadFilePath } from "@/lib/uploads-dir";

export const runtime = "nodejs";

async function serveUploadFile(file: string): Promise<NextResponse> {
  if (!isSafeUploadFilename(file)) {
    return new NextResponse("Not Found", { status: 404 });
  }
  try {
    const buf = await readFile(resolveUploadFilePath(file));
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": mimeFromUploadFilename(file),
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}

/** Serves user uploads from persistent storage (standalone-safe). */
export async function GET(
  _request: Request,
  context: { params: Promise<{ file: string }> },
) {
  const { file } = await context.params;
  return serveUploadFile(decodeURIComponent(file));
}

export async function HEAD(
  _request: Request,
  context: { params: Promise<{ file: string }> },
) {
  const { file } = await context.params;
  const decoded = decodeURIComponent(file);
  if (!isSafeUploadFilename(decoded)) {
    return new NextResponse(null, { status: 404 });
  }
  try {
    await readFile(resolveUploadFilePath(decoded));
    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Type": mimeFromUploadFilename(decoded),
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}