import path from "path";

function isStandaloneCwd(cwd: string): boolean {
  const normalized = cwd.replace(/\\/g, "/");
  return normalized.endsWith("/.next/standalone") || normalized.endsWith(".next/standalone");
}

/**
 * Persist uploads under repo `public/uploads` even when PM2 cwd is `.next/standalone`.
 */
export function resolveUploadsDirectory(): string {
  const cwd = process.cwd();
  if (isStandaloneCwd(cwd)) {
    return path.resolve(cwd, "..", "..", "public", "uploads");
  }
  return path.join(cwd, "public", "uploads");
}

export function resolveUploadFilePath(storageKey: string): string {
  return path.join(resolveUploadsDirectory(), storageKey);
}