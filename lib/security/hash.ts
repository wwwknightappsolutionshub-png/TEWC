import { createHash } from "crypto";

export function hashEmailForBucket(email: string): string {
  const pepper = process.env.SESSION_SECRET ?? "dev";
  return createHash("sha256")
    .update(`email:${email.trim().toLowerCase()}:${pepper}`)
    .digest("hex")
    .slice(0, 32);
}