/** Shared secret for HMACs, session hashes, and IP buckets. */
export function getSigningPepper(): string {
  const pepper = process.env.SESSION_SECRET?.trim() ?? "";
  if (process.env.NODE_ENV === "production" && pepper.length < 32) {
    throw new Error("SESSION_SECRET must be set before handling signed tokens.");
  }
  return pepper || "dev-only-pepper";
}