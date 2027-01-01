import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isBlockedDotPath, isKnownAppPath } from "@/lib/security/paths";
import { isProbeBlocked, recordRouteProbe } from "@/lib/security/probe-edge";

function clientIp(request: NextRequest): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "127.0.0.1";
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = clientIp(request);

  if (isProbeBlocked(ip)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (isBlockedDotPath(pathname)) {
    recordRouteProbe(ip);
    if (isProbeBlocked(ip)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return new NextResponse("Not Found", { status: 404 });
  }

  if (!isKnownAppPath(pathname)) {
    recordRouteProbe(ip);
    if (isProbeBlocked(ip)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  const session = request.cookies.get("tewc_session")?.value;
  const isLogin = pathname === "/permission/login";

  if (pathname.startsWith("/permission") && !isLogin && !session) {
    return NextResponse.redirect(new URL("/permission/login", request.url));
  }
  if (pathname.startsWith("/api/permission") && !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const response = NextResponse.next();
  response.headers.delete("X-Powered-By");

  if (
    pathname === "/" ||
    pathname === "/privacy" ||
    pathname.startsWith("/insights")
  ) {
    response.headers.set("Cache-Control", "private, no-cache, must-revalidate");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|favicon.png|favicon.jpg|icon|apple-icon).*)",
  ],
};