import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getClientIpFromNextRequest } from "@/lib/client-ip-resolve";
import { isBlockedDotPath, isKnownAppPath } from "@/lib/security/paths";
import { isProbeBlocked, recordRouteProbe } from "@/lib/security/probe-edge";
import { isPlausibleSessionToken, TEWC_SESSION_COOKIE } from "@/lib/session-cookie";

async function sessionValidOnServer(request: NextRequest): Promise<boolean> {
  try {
    const checkUrl = new URL("/api/permission/session", request.url);
    const res = await fetch(checkUrl, {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(TEWC_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = getClientIpFromNextRequest(request);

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

  const session = request.cookies.get(TEWC_SESSION_COOKIE)?.value;
  const isLogin =
    pathname === "/permission/login" || pathname.startsWith("/permission/login/");

  if (pathname.startsWith("/permission") && !isLogin) {
    if (!session) {
      return NextResponse.redirect(new URL("/permission/login", request.url));
    }
    if (!isPlausibleSessionToken(session)) {
      const res = NextResponse.redirect(new URL("/permission/login", request.url));
      clearSessionCookie(res);
      return res;
    }
  }

  if (pathname.startsWith("/api/permission") && pathname !== "/api/permission/session") {
    if (!session || !isPlausibleSessionToken(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!(await sessionValidOnServer(request))) {
      const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      clearSessionCookie(res);
      return res;
    }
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