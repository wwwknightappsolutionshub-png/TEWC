import { createHash } from "crypto";
import { getSigningPepper } from "@/lib/security/signing-pepper";

export function hashEmailForBucket(email: string): string {
  return createHash("sha256")
    .update(`email:${email.trim().toLowerCase()}:${getSigningPepper()}`)
    .digest("hex")
    .slice(0, 32);
}