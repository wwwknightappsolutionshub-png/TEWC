/** Routes served by this app (unknown paths count as probe attempts). */
export function isKnownAppPath(pathname: string): boolean {
  if (pathname === "/" || pathname === "/privacy") return true;
  if (pathname.startsWith("/insights")) return true;
  if (pathname.startsWith("/permission")) return true;
  if (pathname.startsWith("/api/public/")) return true;
  if (pathname === "/api/health") return true;
  if (pathname.startsWith("/api/permission/")) return true;
  if (pathname === "/api/cron/publish-scheduled") return true;
  if (pathname === "/api/revalidate") return true;
  if (pathname === "/robots.txt" || pathname === "/sitemap.xml") return true;
  if (pathname === "/manifest.webmanifest") return true;
  if (pathname.startsWith("/uploads/")) return true;
  if (pathname.startsWith("/api/serve-upload/")) return true;
  if (pathname.startsWith("/og/")) return true;
  if (pathname.startsWith("/pwa/")) return true;
  if (pathname.startsWith("/_next/")) return true;
  if (pathname === "/favicon.ico" || pathname === "/favicon.png" || pathname === "/favicon.jpg")
    return true;
  if (pathname === "/icon" || pathname.startsWith("/icon?")) return true;
  if (pathname === "/apple-icon" || pathname.startsWith("/apple-icon?")) return true;
  return false;
}

export function isBlockedDotPath(pathname: string): boolean {
  if (pathname.includes("..")) return true;
  const segments = pathname.split("/").filter(Boolean);
  return segments.some((s) => s.startsWith(".") || s.toLowerCase() === ".env");
}