/** Reject dangerous debug flags on production deployments. */
export function assertNoDebugMode(): void {
  if (process.env.NODE_ENV !== "production") return;
  const debugOn =
    process.env.DEBUG === "true" ||
    process.env.DEBUG === "1" ||
    process.env.NEXT_DEBUG === "true" ||
    process.env.NODE_DEBUG?.length;
  if (debugOn) {
    throw new Error("Debug mode must be disabled in production (unset DEBUG and NODE_DEBUG).");
  }
}