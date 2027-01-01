const ALLOWED_TAGS = new Set([
  "posts",
  "categories",
  "plug-and-play",
  "featured-post",
  "site-settings",
]);

const ALLOWED_PATH_PREFIXES = [
  "/",
  "/privacy",
  "/insights",
  "/permission",
] as const;

export function filterRevalidateTags(tags: string[] | undefined): string[] {
  if (!tags?.length) return [];
  return tags.filter((t) => typeof t === "string" && ALLOWED_TAGS.has(t)).slice(0, 20);
}

export function filterRevalidatePaths(paths: string[] | undefined): string[] {
  if (!paths?.length) return [];
  const out: string[] = [];
  for (const p of paths) {
    if (typeof p !== "string") continue;
    const path = p.trim();
    if (!path.startsWith("/") || path.includes("..")) continue;
    if (!ALLOWED_PATH_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
      continue;
    }
    out.push(path.slice(0, 200));
    if (out.length >= 20) break;
  }
  return out;
}