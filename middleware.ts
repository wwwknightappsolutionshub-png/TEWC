import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("tewc_session")?.value;
  const isLogin = pathname === "/permission/login";

  if (pathname.startsWith("/permission") && !isLogin && !session) {
    return NextResponse.redirect(new URL("/permission/login", request.url));
  }
  if (pathname.startsWith("/api/permission") && !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/permission/:path*", "/api/permission/:path*"],
};