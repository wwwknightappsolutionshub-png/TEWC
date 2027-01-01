import { createHash } from "crypto";
import { headers } from "next/headers";
import { resolveClientIpFromHeaderMap } from "@/lib/client-ip-resolve";
import { getSigningPepper } from "@/lib/security/signing-pepper";

export async function getClientIp(): Promise<string> {
  const h = await headers();
  return resolveClientIpFromHeaderMap((name) => h.get(name));
}

export { getClientIpFromRequest, getClientIpFromNextRequest } from "@/lib/client-ip-resolve";

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${ip}:${getSigningPepper()}`).digest("hex").slice(0, 32);
}