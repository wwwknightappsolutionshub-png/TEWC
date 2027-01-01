import type { NextRequest } from "next/server";

function behindReverseProxy(): boolean {
  return process.env.BEHIND_REVERSE_PROXY === "true";
}

export function resolveClientIpFromHeaderMap(get: (name: string) => string | null): string {
  if (behindReverseProxy()) {
    const real = get("x-real-ip");
    if (real) {
      const first = real.split(",")[0]!.trim();
      if (first) return first;
    }
    return "127.0.0.1";
  }

  const xff = get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  const real = get("x-real-ip");
  if (real) return real.trim();
  return "127.0.0.1";
}

export function getClientIpFromNextRequest(request: NextRequest): string {
  return resolveClientIpFromHeaderMap((name) => request.headers.get(name));
}

export function getClientIpFromRequest(request: Request): string {
  return resolveClientIpFromHeaderMap((name) => request.headers.get(name));
}