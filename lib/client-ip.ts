import { createHash } from "crypto";
import { headers } from "next/headers";

function ipFromHeaderMap(get: (name: string) => string | null): string {
  const xff = get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  const real = get("x-real-ip");
  if (real) return real.trim();
  return "127.0.0.1";
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  return ipFromHeaderMap((name) => h.get(name));
}

export function getClientIpFromRequest(request: Request): string {
  return ipFromHeaderMap((name) => request.headers.get(name));
}

export function hashIp(ip: string): string {
  const pepper = process.env.SESSION_SECRET ?? "dev";
  return createHash("sha256").update(`${ip}:${pepper}`).digest("hex").slice(0, 32);
}