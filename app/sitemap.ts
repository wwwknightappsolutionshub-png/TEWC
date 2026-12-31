import type { MetadataRoute } from "next";
import { listPublishedForSite } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const posts = await listPublishedForSite();
  return [
    { url: `${base}/insights`, changeFrequency: "daily", priority: 0.8 },
    ...posts.map((p) => ({
      url: `${base}/insights/${p.slug}`,
      lastModified: p.publishedAt ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}